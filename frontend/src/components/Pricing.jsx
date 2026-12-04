import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

const PLAN_META = {
  monthly: {
    durationText: '· 1 mês',
    badge: null,
    highlight: false
  },
  semiannual: {
    durationText: '· 6 meses',
    badge: null,
    highlight: false
  },
  annual: {
    durationText: '· 12 meses',
    badge: 'Melhor Custo-Benefício',
    highlight: true
  }
};

function getPlanName(plan, index) {
  const months = Number(plan?.duration_months || 0);
  const type = String(plan?.type || '').toLowerCase();
  const rawName = (plan && typeof plan.name === 'string') ? plan.name.trim() : '';

  if (months === 12 || type === 'annual' || type === 'yearly' || rawName.toLowerCase().includes('pro') || rawName.toLowerCase().includes('anual')) {
    return 'Pro';
  }
  if (months === 6 || type === 'semiannual' || type === 'half_yearly' || rawName.toLowerCase().includes('criador') || rawName.toLowerCase().includes('semestral')) {
    return 'Criador';
  }
  if (months === 1 || type === 'monthly' || rawName.toLowerCase().includes('essencial') || rawName.toLowerCase().includes('mensal')) {
    return 'Essencial';
  }
  if (rawName) {
    return rawName;
  }
  if (index === 0) return 'Essencial';
  if (index === 1) return 'Criador';
  return 'Pro';
}

function inferPlanMeta(plan, planName) {
  const type = String(plan?.type || '').toLowerCase();
  const name = String(planName || '').toLowerCase();
  const months = Number(plan?.duration_months || 0);

  if (type === 'annual' || type === 'yearly' || months === 12 || name.includes('anual') || name.includes('pro')) {
    return { durationText: '· 12 meses', badge: 'Melhor Custo-Benefício', highlight: true };
  }
  if (type === 'semiannual' || type === 'half_yearly' || months === 6 || name.includes('semestral') || name.includes('criador')) {
    return { durationText: '· 6 meses', badge: null, highlight: false };
  }
  if (type === 'monthly' || months === 1 || name.includes('mensal') || name.includes('essencial')) {
    return { durationText: '· 1 mês', badge: null, highlight: false };
  }
  return PLAN_META[type] || {
    durationText: months > 0 ? `· ${months} ${months === 1 ? 'mês' : 'meses'}` : '',
    badge: null,
    highlight: false
  };
}

function formatPriceBRL(price) {
  const num = Number(price);
  if (Number.isNaN(num)) return String(price || '');
  return `R$ ${num.toFixed(2).replace('.', ',')}`;
}

export default function Pricing({ plans, onSelect }) {
  return (
    <section id="pricing" className="py-24 bg-dark-lighter">
      <div className="container-custom">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-display font-bold mb-6">Preços</h2>
          <p className="text-xl text-gray-400">Escolha o período ideal para editar com o S.O.S Editor.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto items-stretch">
          {plans.map((plan, index) => (
            <PricingCard key={plan.id ?? plan.name ?? index} plan={plan} onSelect={onSelect} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

function PricingCard({ plan, onSelect, index }) {
  const planName = getPlanName(plan, index);
  const meta = inferPlanMeta(plan, planName);
  const isHighlighted = meta.highlight;
  const formattedPrice = formatPriceBRL(plan?.price);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1 }}
      className={`relative p-8 rounded-3xl border flex flex-col justify-between ${
        isHighlighted
          ? 'bg-dark-card border-primary shadow-2xl shadow-primary/10'
          : 'bg-dark-card/50 border-white/5 hover:border-white/10'
      }`}
    >
      <div>
        {meta.badge && (
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-primary to-secondary text-white text-xs font-bold px-4 py-1 rounded-full uppercase tracking-wider whitespace-nowrap">
            {meta.badge}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className={`text-2xl md:text-3xl font-display font-extrabold tracking-tight ${isHighlighted ? 'text-primary' : 'text-white'}`}>
            {planName}
          </h3>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400">
            Ativo no App
          </span>
        </div>

        <div className="mb-2">
          <span className="text-4xl font-display font-bold text-white">
            {formattedPrice}
          </span>
          {meta.durationText && (
            <span className="text-gray-400 text-sm ml-2">{meta.durationText}</span>
          )}
        </div>

        <p className="text-sm text-gray-400 mb-6">
          {formattedPrice} {meta.durationText}
        </p>

        <div className="space-y-3.5 mb-8">
          <FeatureItem text="Acesso completo ao editor no app" />
          <FeatureItem text="Ferramentas de corte e publicação na hora online" />
          <FeatureItem text="Botão de download e publicação online com link público para todos" />
          <FeatureItem text="Sem marca d'água" />
          <FeatureItem text="Atualizações incluídas no período" />
        </div>
      </div>

      <button
        onClick={() => onSelect(plan)}
        className={`w-full py-4 rounded-xl font-bold transition-all transform hover:-translate-y-1 active:scale-95 ${
          isHighlighted
            ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-lg shadow-primary/25'
            : 'bg-white/10 hover:bg-white/20 text-white'
        }`}
      >
        Assinar {planName}
      </button>
    </motion.div>
  );
}

function FeatureItem({ text }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <div className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center bg-green-500/20 text-green-500">
        <Check size={12} />
      </div>
      <span className="text-gray-300">{text}</span>
    </div>
  );
}


