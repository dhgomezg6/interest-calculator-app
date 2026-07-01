/**
 * Lógica matemática de simulación para fondos de inversión
 */

/**
 * Realiza la simulación mensual de crecimiento de inversión
 * @param {object} params - Parámetros de la simulación
 * @param {number} params.initialAmount - Monto inicial (Valor principal)
 * @param {number} params.interestRate - Tasa de interés (ej: 13.81)
 * @param {string} params.rateType - Tipo de tasa ('annual' | 'monthly')
 * @param {number} params.duration - Plazo de la inversión
 * @param {string} params.durationUnit - Unidad del plazo ('months' | 'years')
 * @param {number} params.monthlyDeposit - Depósito mensual adicional
 * @param {string} params.depositTiming - Cuándo se realiza el depósito ('start' | 'end')
 * @returns {object} Resultados acumulados e historial mes a mes
 */
export const calculateInvestment = ({
  initialAmount,
  interestRate,
  rateType = 'nominal_annual', // 'effective_annual' | 'nominal_annual' | 'nominal_monthly'
  duration,
  durationUnit = 'months',
  monthlyDeposit = 0,
  depositTiming = 'start',
}) => {
  const initial = Number(initialAmount) || 0;
  const rate = Number(interestRate) || 0;
  const dep = Number(monthlyDeposit) || 0;
  
  // 1. Determinar duración total en meses
  const totalMonths = durationUnit === 'years' ? Number(duration) * 12 : Number(duration);
  if (totalMonths <= 0) {
    return {
      finalBalance: initial,
      totalInvested: initial,
      totalDeposits: 0,
      totalInterest: 0,
      ear: rateType === 'nominal_annual' ? rate : (rateType === 'effective_annual' ? rate : (Math.pow(1 + rate/100, 12) - 1) * 100),
      history: [],
    };
  }

  // 2. Determinar tasa mensual efectiva
  // Backward compat: map legacy values
  const normalizedRateType = rateType === 'annual' ? 'nominal_annual' : (rateType === 'monthly' ? 'nominal_monthly' : rateType);
  
  let monthlyRateFraction;
  if (normalizedRateType === 'effective_annual') {
    // EA → monthly: (1 + EA)^(1/12) - 1
    monthlyRateFraction = Math.pow(1 + rate / 100, 1 / 12) - 1;
  } else if (normalizedRateType === 'nominal_monthly') {
    // Monthly rate entered directly
    monthlyRateFraction = rate / 100;
  } else {
    // nominal_annual (default): NA / 12
    monthlyRateFraction = (rate / 100) / 12;
  }
  
  let balance = initial;
  let totalInvested = initial;
  let totalDeposits = 0;
  const history = [];

  for (let month = 1; month <= totalMonths; month++) {
    const startBalance = balance;
    let added = 0;
    
    // Si el depósito es al inicio de mes
    if (depositTiming === 'start') {
      added = dep;
      balance += added;
      totalInvested += added;
      totalDeposits += added;
    }
    
    const interest = balance * monthlyRateFraction;
    balance += interest;
    
    // Si el depósito es al final de mes
    if (depositTiming === 'end') {
      added = dep;
      balance += added;
      totalInvested += added;
      totalDeposits += added;
    }

    history.push({
      period: month,
      startBalance,
      added,
      interest,
      interestAccumulated: (month === 1 ? 0 : history[month - 2].interestAccumulated) + interest,
      endBalance: balance,
      totalInvested,
    });
  }

  // Tasa Efectiva Anual (EAR) calculada en base a la capitalización mensual
  const ear = (Math.pow(1 + monthlyRateFraction, 12) - 1) * 100;

  return {
    finalBalance: balance,
    totalInvested,
    totalDeposits,
    totalInterest: balance - totalInvested,
    ear,
    history,
  };
};
