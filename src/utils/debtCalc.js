/**
 * Lógica matemática de amortización y simulador de abonos extras para Deudas
 */

/**
 * Calcula la amortización de una deuda y compara la original con la simulación
 * @param {object} params - Parámetros de la deuda
 * @param {number} params.principal - Valor de la deuda
 * @param {number} params.annualRate - Tasa de interés anual nominal (ej: 24%)
 * @param {number} params.installments - Plazo original en cuotas (meses)
 * @param {number} params.insuranceFixed - Seguro de vida mensual (cargo fijo)
 * @param {number} params.insurancePercentage - Seguro mensual (% del saldo)
 * @param {array} params.extraordinaryPayments - Lista de cuotas extraordinarias programadas [{ month: 6, amount: 1000000 }]
 * @param {number} params.recurringAdditional - Abono extra recurrente mensual a capital
 * @param {array} params.oneTimeAdditional - Lista de abonos extras únicos a capital [{ month: 3, amount: 500000 }]
 * @param {string} params.simulationType - Tipo de simulación ('reduce_term' | 'reduce_installment')
 * @returns {object} Resúmenes de tabla original, simulada y ahorros obtenidos
 */
export const calculateDebt = ({
  principal,
  annualRate,
  installments,
  insuranceFixed = 0,
  insurancePercentage = 0,
  extraordinaryPayments = [],
  recurringAdditional = 0,
  oneTimeAdditional = [],
  simulationType = 'reduce_term',
  rateType = 'nominal_annual', // 'effective_annual' | 'nominal_annual' | 'nominal_monthly'
  durationUnit = 'months', // 'months' | 'years'
}) => {
  const p = Number(principal) || 0;
  const r = Number(annualRate) || 0;
  const rawInstallments = Number(installments) || 0;
  const n = durationUnit === 'years' ? rawInstallments * 12 : rawInstallments;
  const insFixed = Number(insuranceFixed) || 0;
  const insPct = Number(insurancePercentage) || 0;
  const recAdd = Number(recurringAdditional) || 0;
  
  // Convert interest rate to monthly effective rate based on type
  let monthlyRateFraction;
  if (rateType === 'effective_annual') {
    // EA → monthly: (1 + EA)^(1/12) - 1
    monthlyRateFraction = Math.pow(1 + r / 100, 1 / 12) - 1;
  } else if (rateType === 'nominal_monthly') {
    // Monthly rate entered directly
    monthlyRateFraction = r / 100;
  } else {
    // nominal_annual (default): NA / 12
    monthlyRateFraction = (r / 100) / 12;
  }

  // Función interna para simular amortización
  const generateAmortization = (isSimulated) => {
    let balance = p;
    let schedule = [];
    
    // Cuota mensual base original mediante sistema francés
    // Cuota = P * i / (1 - (1 + i)^-n)
    let currentBasePayment = 0;
    if (monthlyRateFraction > 0) {
      currentBasePayment = (p * monthlyRateFraction) / (1 - Math.pow(1 + monthlyRateFraction, -n));
    } else if (n > 0) {
      currentBasePayment = p / n;
    }

    let totalInterest = 0;
    let totalInsurance = 0;
    let totalPaid = 0;
    let totalPrincipalPaid = 0;

    // Límite de 360 meses (30 años) para evitar bucles infinitos
    for (let month = 1; month <= 360; month++) {
      if (balance <= 0.01) break;

      const interest = balance * monthlyRateFraction;
      const insurance = insFixed + balance * (insPct / 100);
      
      let basePayment = currentBasePayment;
      
      // Ajustar si la cuota base excede el saldo pendiente + intereses
      if (balance + interest < basePayment) {
        basePayment = balance + interest;
      }
      
      let principalPaid = basePayment - interest;
      if (principalPaid < 0) principalPaid = 0;

      // Buscar si hay cuota extraordinaria programada en este mes
      const extraPayObj = extraordinaryPayments.find(item => Number(item.month) === month);
      const extraordinaryAmount = extraPayObj ? Number(extraPayObj.amount) : 0;

      // Buscar si hay abono adicional único programado en este mes (sólo en la simulación)
      let additionalAmount = 0;
      if (isSimulated) {
        const oneTimeObj = oneTimeAdditional.find(item => Number(item.month) === month);
        const oneTimeAmount = oneTimeObj ? Number(oneTimeObj.amount) : 0;
        additionalAmount = oneTimeAmount + recAdd;
      }

      // Sumar toda la amortización a capital del mes
      let monthlyPrincipalPaid = principalPaid + extraordinaryAmount + additionalAmount;

      // Si supera el saldo restante, ajustar el principal pagado
      if (monthlyPrincipalPaid > balance) {
        const excess = monthlyPrincipalPaid - balance;
        monthlyPrincipalPaid = balance;
        
        // Ajustar componentes
        if (extraordinaryAmount + additionalAmount > balance) {
          // Las cuotas extras solas cubren o superan el saldo
          additionalAmount = Math.max(0, balance - extraordinaryAmount - principalPaid);
        }
        principalPaid = balance - extraordinaryAmount - additionalAmount;
        if (principalPaid < 0) principalPaid = 0;
      }

      const endBalance = balance - monthlyPrincipalPaid;
      const totalMonthPayment = principalPaid + interest + insurance + extraordinaryAmount + additionalAmount;

      schedule.push({
        period: month,
        startBalance: balance,
        basePayment,
        principalPaid,
        interest,
        insurance,
        extraordinaryAmount,
        additionalAmount,
        totalMonthPayment,
        endBalance,
      });

      totalInterest += interest;
      totalInsurance += insurance;
      totalPaid += totalMonthPayment;
      totalPrincipalPaid += monthlyPrincipalPaid;

      balance = endBalance;

      // Si es simulación y reducimos cuota mensual, recalculamos la cuota base para el próximo mes
      if (isSimulated && simulationType === 'reduce_installment' && (extraordinaryAmount > 0 || additionalAmount > 0) && balance > 0) {
        const remainingMonths = n - month;
        if (remainingMonths > 0) {
          if (monthlyRateFraction > 0) {
            currentBasePayment = (balance * monthlyRateFraction) / (1 - Math.pow(1 + monthlyRateFraction, -remainingMonths));
          } else {
            currentBasePayment = balance / remainingMonths;
          }
        }
      }
    }

    return {
      schedule,
      totalInterest,
      totalInsurance,
      totalPaid,
      duration: schedule.length,
      monthlyInstallment: schedule.length > 0 ? schedule[0].basePayment : 0,
    };
  };

  const original = generateAmortization(false);
  const simulated = generateAmortization(true);

  return {
    original,
    simulated,
    interestSaved: Math.max(0, original.totalInterest - simulated.totalInterest),
    monthsSaved: Math.max(0, original.duration - simulated.duration),
    totalPaidSaved: Math.max(0, original.totalPaid - simulated.totalPaid),
  };
};
