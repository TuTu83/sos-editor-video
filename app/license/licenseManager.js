const { readJson, writeJson } = require('../storage/storageProvider');
const { getMachineFingerprint } = require('../security/deviceId');
const { API_BASE_URL, DEFAULT_TRIAL_DAYS, DEFAULT_RETENTION_DAYS, MASTER_KEY } = require('../config/licenseConfig');
const { getTrialStatus } = require('../trial/trialManager');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isValidEmail(email) {
    return EMAIL_REGEX.test(String(email || '').trim().toLowerCase());
}

function getCurrentLicense() {
    return readJson('license.json') || null;
}

function saveLicense(license) {
    writeJson('license.json', license);
}

function getAccountProfile() {
    return readJson('account.json') || null;
}

function saveAccountProfile(profile) {
    writeJson('account.json', profile);
}

function isTruthy(val, fallback = false) {
    if (val === undefined || val === null || val === '') return fallback;
    return val === true || val === 1 || String(val).toLowerCase() === 'true' || String(val) === '1';
}

function buildPlanItem(raw, prefix, defaults) {
    const pixEnabled = isTruthy(raw[prefix + '_pix'], defaults.pixEnabled);
    const debitEnabled = isTruthy(raw[prefix + '_debit'], defaults.debitEnabled);
    const creditEnabled = isTruthy(raw[prefix + '_credit'], defaults.creditEnabled);
    const legacyCard = raw[prefix + '_card'] !== undefined ? isTruthy(raw[prefix + '_card'], false) : (debitEnabled || creditEnabled);
    const effectiveDebit = raw[prefix + '_debit'] !== undefined ? debitEnabled : (defaults.debitEnabled && legacyCard);
    const effectiveCredit = raw[prefix + '_credit'] !== undefined ? creditEnabled : defaults.creditEnabled;
    const cardEnabled = effectiveDebit || effectiveCredit || legacyCard;

    return {
        id: defaults.id,
        name: String(raw[prefix + '_name'] || defaults.name),
        price: Number(raw[prefix + '_price'] ?? defaults.price),
        months: defaults.months,
        active: isTruthy(raw[prefix + '_active'], defaults.active),
        pixEnabled,
        debitEnabled: effectiveDebit,
        creditEnabled: effectiveCredit,
        cardEnabled,
        checkoutUrl: String(raw[prefix + '_url'] || raw[prefix + '_checkout_url'] || defaults.checkoutUrl || '')
    };
}

function inferMonthsFromPlanType(typeOrId, fallbackMonths = 1) {
    const key = String(typeOrId || '').toLowerCase();
    if (key.includes('free') || key.includes('grat')) return 0;
    if (key.includes('annual') || key.includes('year') || key.includes('anu')) return 12;
    if (key.includes('semiannual') || key.includes('semi') || key.includes('sem')) return 6;
    if (key.includes('quarter') || key.includes('tri')) return 3;
    if (key.includes('monthly') || key.includes('month') || key.includes('men')) return 1;
    return fallbackMonths;
}

function isFreePlanItem(item = {}) {
    const typeKey = String(item.type || item.slug || item.id || '').toLowerCase();
    const nameKey = String(item.name || '').toLowerCase();
    const priceNum = Number(item.price ?? 0);
    return (
        typeKey.includes('free') ||
        typeKey.includes('grat') ||
        nameKey.includes('gratuito') ||
        nameKey === 'free' ||
        priceNum <= 0
    );
}

function normalizeRemotePlansList(rawPlans, settings = {}, fallbackPlans = []) {
    if (!Array.isArray(rawPlans) || rawPlans.length === 0) {
        return fallbackPlans.filter((p) => !isFreePlanItem(p));
    }
    const defaultPix = settings.pix_key ? true : isTruthy(settings.default_pix, true);
    const defaultDebit = isTruthy(settings.default_debit, true);
    const defaultCredit = isTruthy(settings.default_credit, false);

    return rawPlans
        .filter((item) => !isFreePlanItem(item))
        .map((item, index) => {
            const planKey = String(item.type || item.slug || item.id || ('plan_' + (index + 1)));
            const months = Number(item.months ?? inferMonthsFromPlanType(planKey, 1));
            const pixEnabled = item.pix_enabled !== undefined ? isTruthy(item.pix_enabled, defaultPix) : defaultPix;
            const debitEnabled = item.debit_enabled !== undefined ? isTruthy(item.debit_enabled, defaultDebit) : defaultDebit;
            const creditEnabled = item.credit_enabled !== undefined ? isTruthy(item.credit_enabled, defaultCredit) : defaultCredit;

            return {
                id: String(item.id ?? planKey),
                type: planKey,
                name: String(item.name || ('Plano ' + (index + 1))),
                price: Number(item.price ?? 0),
                months,
                active: isTruthy(item.active, true),
                pixEnabled,
                debitEnabled,
                creditEnabled,
                cardEnabled: debitEnabled || creditEnabled,
                checkoutUrl: String(item.checkout_url || item.url || '')
            };
        });
}

function getDefaultPlansConfig(raw = {}) {
    return {
        billingEnabled: isTruthy(raw.billing_enabled ?? raw.payment_active, false),
        trialDays: Math.max(1, Number(raw.trial_days || DEFAULT_TRIAL_DAYS)),
        retentionDaysAfterExpiry: Math.max(1, Number(raw.retention_days_after_expiry || DEFAULT_RETENTION_DAYS)),
        pixKey: String(raw.pix_key || ''),
        plans: [
            buildPlanItem(raw, 'plan_monthly', { id: 'monthly', name: 'Mensal', price: 4.99, months: 1, active: true, pixEnabled: true, debitEnabled: true, creditEnabled: false, checkoutUrl: '' }),
            buildPlanItem(raw, 'plan_semiannual', { id: 'semiannual', name: 'Semestral', price: 25.90, months: 6, active: true, pixEnabled: true, debitEnabled: true, creditEnabled: false, checkoutUrl: '' }),
            buildPlanItem(raw, 'plan_annual', { id: 'annual', name: 'Anual', price: 39.90, months: 12, active: true, pixEnabled: true, debitEnabled: true, creditEnabled: false, checkoutUrl: '' })
        ]
    };
}
async function fetchJsonWithTimeout(url, timeoutMs = 3500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return await res.json();
    } finally {
        clearTimeout(timer);
    }
}

async function fetchRemoteBillingConfig(machineId, email) {
    const cached = readJson('billing_config.json');
    try {
        const params = new URLSearchParams();
        if (machineId) params.set('device_id', machineId);
        if (email) params.set('email', email);

        const [statusResult, configResult] = await Promise.allSettled([
            fetchJsonWithTimeout(`${API_BASE_URL}/api/license/status?${params.toString()}`),
            fetchJsonWithTimeout(`${API_BASE_URL}/api/config`)
        ]);

        const statusJson = statusResult.status === 'fulfilled' ? statusResult.value : null;
        const configJson = configResult.status === 'fulfilled' ? configResult.value : null;

        if (!statusJson && !configJson) throw new Error('Falha ao consultar API remota');

        const statusPayload = statusJson?.data || statusJson || {};
        const licObj = (statusPayload.license && typeof statusPayload.license === 'object') ? statusPayload.license : {};
        const configPayload = configJson?.data || configJson || {};
        const mergedSettings = { ...(configPayload.settings || {}), ...(statusPayload.settings || {}) };
        const baseConfig = getDefaultPlansConfig({ ...configPayload, ...statusPayload, ...mergedSettings });
        const rawPlans = Array.isArray(configPayload.plans) && configPayload.plans.length > 0
            ? configPayload.plans
            : (Array.isArray(statusPayload.plans) ? statusPayload.plans : null);
        const normalizedPlans = normalizeRemotePlansList(rawPlans, mergedSettings, baseConfig.plans);

        const grantReasonText = String(
            licObj.grant_reason ||
            licObj.reason ||
            statusPayload.grant_reason ||
            statusPayload.reason ||
            ''
        );
        const inferredFromReason = /essencial|mensal|\b30\s*dias\b|\b1\s*m[e?]s\b/i.test(grantReasonText)
            ? 'Essencial'
            : (/criador|semestral|180\s*dias|0?6\s*meses/i.test(grantReasonText)
                ? 'Criador'
                : (/pro|anual|365\s*dias|12\s*meses/i.test(grantReasonText) ? 'Pro' : null));

        const resolvedRemotePlanName =
            statusPayload.plan_name ||
            statusPayload.planName ||
            licObj.plan_name ||
            licObj.planName ||
            inferredFromReason ||
            (statusPayload.plan && statusPayload.plan.name) ||
            (statusPayload.user && statusPayload.user.plan_name) ||
            null;
        const resolvedRemoteExpires =
            licObj.grant_expires_at ||
            licObj.subscription_expires_at ||
            licObj.expires_at ||
            statusPayload.expires_at ||
            statusPayload.subscription_expires_at ||
            statusPayload.grant_expires_at ||
            (statusPayload.user && (statusPayload.user.subscription_expires_at || statusPayload.user.grant_expires_at)) ||
            null;
        const merged = {
            ...baseConfig,
            plans: normalizedPlans,
            remoteStatus: { ...statusPayload, ...licObj, license: licObj },
            remoteLicense: licObj,
            remoteUser: statusPayload.user || null,
            remoteExpiresAt: resolvedRemoteExpires,
            remotePlanName: resolvedRemotePlanName
        };
        writeJson('billing_config.json', merged);
        return merged;
    } catch (_) {
        return cached || getDefaultPlansConfig({});
    }
}
async function registerUserEmail({ email, fullName }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(fullName || '').trim();
    if (!isValidEmail(cleanEmail)) {
        return { success: false, error: 'invalid_email', message: 'Informe um e-mail válido.' };
    }
    const machineId = getMachineFingerprint();
    const profile = {
        email: cleanEmail,
        fullName: cleanName || null,
        machineId,
        updatedAt: new Date().toISOString()
    };
    saveAccountProfile(profile);

    try {
        const res = await fetch(`${API_BASE_URL}/api/user/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: cleanEmail,
                name: cleanName || null,
                display_name: cleanName || null,
                device_id: machineId
            })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data?.success === false) {
            const errMsg = data?.error || `Falha ao sincronizar cadastro (${res.status})`;
            console.warn('[licenseManager] Falha ao sincronizar cadastro remoto:', errMsg);
            return {
                success: false,
                error: 'remote_sync_failed',
                message: `Salvo localmente, mas falhou ao enviar para o servidor: ${errMsg}`,
                profile
            };
        }
        return { success: true, profile, remote: data };
    } catch (err) {
        const netMsg = err?.message || String(err);
        console.warn('[licenseManager] Erro de rede ao sincronizar cadastro:', netMsg);
        return {
            success: false,
            error: 'network_error',
            message: `Salvo localmente, mas sem conexão com o servidor: ${netMsg}`,
            profile
        };
    }
}

async function evaluateLicenseAtStartup() {
    const machineId = getMachineFingerprint();
    const account = getAccountProfile();
    const license = getCurrentLicense();
    const remote = await fetchRemoteBillingConfig(machineId, account?.email || null);

    const hasValidEmail = Boolean(account && isValidEmail(account.email));
    const remStatus = remote.remoteStatus || {};
    const remLic = remote.remoteLicense || remStatus.license || {};
    const hasActiveGrant = Boolean(
        remLic.grant_active === true ||
        Number(remLic.grant_active) === 1 ||
        remStatus.grant_active === true ||
        Number(remStatus.grant_active) === 1 ||
        remLic.status === 'admin_override_active' ||
        remStatus.status === 'admin_override_active'
    );
    const hasActiveSub = Boolean(
        remLic.subscription_active === true ||
        remLic.subscription_status === 'active' ||
        remLic.status === 'subscription_active' ||
        remStatus.subscription_active === true ||
        remStatus.subscription_status === 'active' ||
        remStatus.status === 'subscription_active' ||
        (remote.remoteUser && remote.remoteUser.subscription_active)
    );
    const remoteResponded = Boolean(remote && (remote.remoteStatus || remote.remoteUser || remote.remotePlanName !== undefined));
    const remoteHasActiveAccess = Boolean(hasActiveGrant || hasActiveSub);

    if (remoteResponded && !remoteHasActiveAccess && license && license.licenseKey !== MASTER_KEY) {
        saveLicense({ status: 'revoked', revokedAt: new Date().toISOString() });
    }

    const activeLocalLicense = (!remoteResponded || remoteHasActiveAccess || license?.licenseKey === MASTER_KEY)
        ? license
        : null;

    const expiresAt = remLic.grant_expires_at || remLic.subscription_expires_at || remLic.expires_at || remStatus.expires_at || remote.remoteExpiresAt || activeLocalLicense?.expiresAt || null;
    const notExpired = !expiresAt || new Date(expiresAt) > new Date();
    const isPaidActive = Boolean(
        (hasActiveGrant && notExpired) ||
        (hasActiveSub && notExpired) ||
        (activeLocalLicense && activeLocalLicense.status === 'active' && notExpired)
    );
    const grantReasonText = String(
        remLic.grant_reason ||
        remLic.reason ||
        remStatus.reason ||
        ''
    );
    const planIdNum = Number(
        remStatus.plan_id ??
        remLic.plan_id ??
        remLic.grant_plan_id ??
        remote.remoteUser?.plan_id ??
        0
    );
    const planFromList = Array.isArray(remote.plans)
        ? remote.plans.find(p => Number(p.id) === planIdNum)
        : null;
    const fallbackPlanById =
        planIdNum === 2 ? 'Essencial' :
        planIdNum === 3 ? 'Criador' :
        planIdNum === 4 ? 'Pro' :
        null;
    const planFromReason = /\bpro\b|anual|365\s*dias|12\s*meses/i.test(grantReasonText)
        ? 'Pro'
        : (/criador|semestral|180\s*dias|0?6\s*meses/i.test(grantReasonText)
            ? 'Criador'
            : (/essencial|mensal|\b30\s*dias\b|\b1\s*m[e?]s\b/i.test(grantReasonText) ? 'Essencial' : null));

    const resolvedPlanName = remoteHasActiveAccess
        ? (
            remote.remotePlanName ||
            fallbackPlanById ||
            planFromList?.name ||
            planFromReason ||
            activeLocalLicense?.planName ||
            'Plano Ativo'
        )
        : (activeLocalLicense?.planName || null);

    const activePlans = remote.plans.filter(p => p.active);

    if (isPaidActive) {
        return {
            allowed: true,
            mode: 'licensed',
            requiresEmail: false,
            email: account?.email || remote.remoteUser?.email || null,
            planName: resolvedPlanName,
            expiresAt,
            trialRemainingDays: 0,
            retentionDaysAfterExpiry: remote.retentionDaysAfterExpiry,
            plans: activePlans,
            pixKey: remote.pixKey,
            reason: null
        };
    }

    if (!remote.billingEnabled) {
        return {
            allowed: true,
            mode: 'unrestricted',
            requiresEmail: !hasValidEmail,
            email: account?.email || null,
            planName: null,
            expiresAt: null,
            trialRemainingDays: 0,
            retentionDaysAfterExpiry: remote.retentionDaysAfterExpiry,
            plans: activePlans,
            pixKey: remote.pixKey,
            reason: null
        };
    }

    if (!hasValidEmail) {
        return {
            allowed: false,
            mode: 'email_required',
            requiresEmail: true,
            email: null,
            planName: null,
            expiresAt: null,
            trialRemainingDays: remote.trialDays,
            retentionDaysAfterExpiry: remote.retentionDaysAfterExpiry,
            plans: activePlans,
            pixKey: remote.pixKey,
            reason: 'email_required'
        };
    }

    const trial = getTrialStatus({
        billingEnabled: true,
        trialDays: remote.trialDays,
        email: account.email
    });

    if (!trial.expired) {
        return {
            allowed: true,
            mode: 'trial',
            requiresEmail: false,
            email: account.email,
            planName: null,
            expiresAt: trial.trial?.endDate || null,
            trialRemainingDays: trial.remainingDays,
            retentionDaysAfterExpiry: remote.retentionDaysAfterExpiry,
            plans: activePlans,
            pixKey: remote.pixKey,
            reason: null
        };
    }

    return {
        allowed: false,
        mode: 'blocked',
        requiresEmail: false,
        email: account.email,
        planName: null,
        expiresAt: trial.trial?.endDate || null,
        trialRemainingDays: 0,
        retentionDaysAfterExpiry: remote.retentionDaysAfterExpiry,
        plans: activePlans,
        pixKey: remote.pixKey,
        reason: 'trial_expired'
    };
}

async function activateLicenseKey(licenseKey, planInfo = null) {
    const machineId = getMachineFingerprint();
    const account = getAccountProfile();
    const months = Number(planInfo?.months || 1);
    const expiresAt = new Date(Date.now() + months * 30 * 24 * 60 * 60 * 1000).toISOString();

    if (licenseKey === MASTER_KEY) {
        const record = {
            licenseKey,
            machineId,
            email: account?.email || null,
            planName: planInfo?.name || 'Mensal',
            months,
            expiresAt,
            status: 'active',
            isMasterKey: true,
            activatedAt: new Date().toISOString()
        };
        saveLicense(record);
        return { success: true, mode: 'licensed', license: record };
    }

    return { success: false, error: 'invalid_license' };
}

module.exports = {
    isValidEmail,
    registerUserEmail,
    getAccountProfile,
    evaluateLicenseAtStartup,
    activateLicenseKey,
    getCurrentLicense
};



