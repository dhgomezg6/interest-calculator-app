import React, { useState, useMemo, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  StatusBar,
  TextInput,
  Platform,
  LayoutAnimation,
  UIManager,
  Animated,
  Modal,
  Pressable,
  Dimensions,
} from 'react-native';
import { COLORS, BORDER_RADIUS, SPACING } from './src/styles/theme';

// Import calculations
import { calculateInvestment } from './src/utils/investmentCalc';
import { calculateDebt } from './src/utils/debtCalc';
import { formatCurrency, formatPercent } from './src/utils/helpers';

// Import components
import Card from './src/components/Card';
import CustomInput from './src/components/CustomInput';
import TabSelector from './src/components/TabSelector';
import CustomChart from './src/components/CustomChart';
import InfoModal from './src/components/InfoModal';

// Enable layout animation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const HEADER_HEIGHT = 56;
const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 44;

export default function App() {
  // Navigation / Main Modes
  const [appMode, setAppMode] = useState('investment'); // 'investment' | 'debt'
  const [calcMode, setCalcMode] = useState('basic'); // 'basic' | 'advanced'

  // Dropdown menu state
  const [menuVisible, setMenuVisible] = useState(false);

  // Info Modal State
  const [infoModalVisible, setInfoModalVisible] = useState(false);
  const [infoModalTitle, setInfoModalTitle] = useState('');
  const [infoModalText, setInfoModalText] = useState('');

  // Expandable list items
  const [expandedItems, setExpandedItems] = useState({});

  // ----------------------------------------------------
  // INVESTMENT CALCULATOR STATE
  // ----------------------------------------------------
  const [invInitial, setInvInitial] = useState(1500000);
  const [invRate, setInvRate] = useState(13.81);
  const [invRateType, setInvRateType] = useState('nominal_annual'); // 'effective_annual' | 'nominal_annual' | 'nominal_monthly'
  const [invDuration, setInvDuration] = useState(15);
  const [invDurationUnit, setInvDurationUnit] = useState('months'); // 'months' | 'years'
  const [invMonthlyDeposit, setInvMonthlyDeposit] = useState(400000);
  const [invDepositTiming, setInvDepositTiming] = useState('start'); // 'start' | 'end'
  const [invGrouping, setInvGrouping] = useState('month'); // 'month' | 'year'

  // ----------------------------------------------------
  // DEBT CALCULATOR STATE
  // ----------------------------------------------------
  const [debtPrincipal, setDebtPrincipal] = useState(10000000);
  const [debtRate, setDebtRate] = useState(24); // nominal annual rate
  const [debtRateType, setDebtRateType] = useState('nominal_annual'); // 'effective_annual' | 'nominal_annual' | 'nominal_monthly'
  const [debtInstallments, setDebtInstallments] = useState(12);
  const [debtDurationUnit, setDebtDurationUnit] = useState('months'); // 'months' | 'years'
  const [debtInsType, setDebtInsType] = useState('fixed'); // 'fixed' | 'percent'
  const [debtInsValue, setDebtInsValue] = useState(10000); // 10k fixed monthly insurance
  
  // Extraordinary payments state (List of scheduled extra payments)
  const [debtExtraordinaryList, setDebtExtraordinaryList] = useState([]);
  const [extraMonthInput, setExtraMonthInput] = useState('');
  const [extraAmountInput, setExtraAmountInput] = useState('');

  // Simulation of additional capital prepayments
  const [simulateExtra, setSimulateExtra] = useState(false);
  const [debtRecAdd, setDebtRecAdd] = useState(500000); // recurring monthly capital payment
  const [debtSimulationType, setDebtSimulationType] = useState('reduce_term'); // 'reduce_term' | 'reduce_installment'
  
  // One-time additional payments state
  const [debtOneTimeAddList, setDebtOneTimeAddList] = useState([]);
  const [oneTimeMonthInput, setOneTimeMonthInput] = useState('');
  const [oneTimeAmountInput, setOneTimeAmountInput] = useState('');

  // ----------------------------------------------------
  // HELPERS FOR INFO TRIGGER
  // ----------------------------------------------------
  const triggerInfo = (title, text) => {
    setInfoModalTitle(title);
    setInfoModalText(text);
    setInfoModalVisible(true);
  };

  // Toggle list item expansion
  const toggleExpand = (key) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedItems(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Reset calculations
  const resetForm = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (appMode === 'investment') {
      setInvInitial(1500000);
      setInvRate(13.81);
      setInvRateType('nominal_annual');
      setInvDuration(15);
      setInvDurationUnit('months');
      setInvMonthlyDeposit(400000);
      setInvDepositTiming('start');
    } else {
      setDebtPrincipal(10000000);
      setDebtRate(24);
      setDebtRateType('nominal_annual');
      setDebtInstallments(12);
      setDebtDurationUnit('months');
      setDebtInsType('fixed');
      setDebtInsValue(10000);
      setDebtExtraordinaryList([]);
      setDebtOneTimeAddList([]);
      setDebtRecAdd(500000);
      setDebtSimulationType('reduce_term');
      setSimulateExtra(false);
    }
  };

  // Get the rate type label for display
  const getRateTypeLabel = (rateType) => {
    switch (rateType) {
      case 'effective_annual': return 'E.A.';
      case 'nominal_annual': return 'N.A.';
      case 'nominal_monthly': return 'N.M.';
      default: return 'N.A.';
    }
  };

  // Get the interest rate label based on mode and rate type
  const getInterestLabel = (rateType) => {
    switch (rateType) {
      case 'effective_annual': return 'Tasa de interés (% E.A.)';
      case 'nominal_annual': return 'Tasa de interés (% N.A.)';
      case 'nominal_monthly': return 'Tasa de interés (% N.M.)';
      default: return 'Tasa de interés (%)';
    }
  };

  // Get debt plazo label
  const getDebtPlazoLabel = () => {
    if (calcMode === 'advanced') {
      return debtDurationUnit === 'years' ? 'Plazo (Años)' : 'Plazo (Meses)';
    }
    return 'Plazo (Meses)';
  };

  // ----------------------------------------------------
  // MEMOIZED INVESTMENT CALCULATIONS
  // ----------------------------------------------------
  const investmentResults = useMemo(() => {
    if (appMode !== 'investment') return null;
    
    return calculateInvestment({
      initialAmount: invInitial,
      interestRate: invRate,
      rateType: invRateType,
      duration: invDuration,
      durationUnit: invDurationUnit,
      monthlyDeposit: invMonthlyDeposit,
      depositTiming: invDepositTiming,
    });
  }, [
    appMode,
    invInitial,
    invRate,
    invRateType,
    invDuration,
    invDurationUnit,
    invMonthlyDeposit,
    invDepositTiming,
  ]);

  // Aggregated Investment History for Chart & Details (Por mes vs Por año)
  const investmentChartData = useMemo(() => {
    if (!investmentResults) return { data1: [], data2: [], labels: [] };
    const { history } = investmentResults;

    if (invGrouping === 'year' && history.length > 12) {
      // Group by year
      const yearsData1 = [];
      const yearsData2 = [];
      const yearsLabels = [];
      
      // Starting point
      yearsData1.push(invInitial);
      yearsData2.push(invInitial);
      yearsLabels.push('0');

      history.forEach((h, index) => {
        const monthNum = index + 1;
        if (monthNum % 12 === 0 || monthNum === history.length) {
          yearsData1.push(h.endBalance);
          yearsData2.push(h.totalInvested);
          yearsLabels.push(String(Math.ceil(monthNum / 12)));
        }
      });

      return { data1: yearsData1, data2: yearsData2, labels: yearsLabels };
    } else {
      // Group by month
      const monthsData1 = [invInitial];
      const monthsData2 = [invInitial];
      const monthsLabels = ['0'];

      history.forEach((h) => {
        monthsData1.push(h.endBalance);
        monthsData2.push(h.totalInvested);
        monthsLabels.push(String(h.period));
      });

      return { data1: monthsData1, data2: monthsData2, labels: monthsLabels };
    }
  }, [investmentResults, invGrouping, invInitial]);

  // Expandable list items grouped by Year / Month
  const investmentListItems = useMemo(() => {
    if (!investmentResults) return [];
    const { history } = investmentResults;

    if (invGrouping === 'year') {
      // Aggregate by year
      const years = [];
      let currentYear = 1;
      let startBalance = invInitial;
      let yearlyInterest = 0;
      let yearlyDeposits = 0;
      
      history.forEach((h, index) => {
        yearlyInterest += h.interest;
        yearlyDeposits += h.added;
        
        const isYearEnd = (index + 1) % 12 === 0;
        const isFinal = index === history.length - 1;

        if (isYearEnd || isFinal) {
          years.push({
            id: `year-${currentYear}`,
            title: `Año ${currentYear}`,
            startBalance,
            deposits: yearlyDeposits,
            interest: yearlyInterest,
            endBalance: h.endBalance,
          });
          
          // Set values for next year
          startBalance = h.endBalance;
          yearlyInterest = 0;
          yearlyDeposits = 0;
          currentYear++;
        }
      });
      return years;
    } else {
      // Return monthly items directly
      return history.map(h => ({
        id: `month-${h.period}`,
        title: `Mes ${h.period}`,
        startBalance: h.startBalance,
        deposits: h.added,
        interest: h.interest,
        endBalance: h.endBalance,
      }));
    }
  }, [investmentResults, invGrouping, invInitial]);

  // ----------------------------------------------------
  // MEMOIZED DEBT CALCULATIONS
  // ----------------------------------------------------
  const debtResults = useMemo(() => {
    if (appMode !== 'debt') return null;

    return calculateDebt({
      principal: debtPrincipal,
      annualRate: debtRate,
      installments: debtInstallments,
      insuranceFixed: debtInsType === 'fixed' ? debtInsValue : 0,
      insurancePercentage: debtInsType === 'percent' ? debtInsValue : 0,
      extraordinaryPayments: debtExtraordinaryList,
      recurringAdditional: simulateExtra ? debtRecAdd : 0,
      oneTimeAdditional: simulateExtra ? debtOneTimeAddList : [],
      simulationType: debtSimulationType,
      rateType: calcMode === 'advanced' ? debtRateType : 'nominal_annual',
      durationUnit: calcMode === 'advanced' ? debtDurationUnit : 'months',
    });
  }, [
    appMode,
    debtPrincipal,
    debtRate,
    debtRateType,
    debtInstallments,
    debtDurationUnit,
    debtInsType,
    debtInsValue,
    debtExtraordinaryList,
    simulateExtra,
    debtRecAdd,
    debtOneTimeAddList,
    debtSimulationType,
    calcMode,
  ]);

  const debtChartData = useMemo(() => {
    if (!debtResults) return { data1: [], data2: [], labels: [] };
    
    // Choose schedule to graph: simulated schedule if simulation is active, otherwise original
    const targetSchedule = simulateExtra ? debtResults.simulated.schedule : debtResults.original.schedule;
    const startPrincipal = debtPrincipal;
    
    const balanceHistory = [startPrincipal];
    const paidHistory = [0];
    const labels = ['0'];

    let cumulativePaid = 0;
    targetSchedule.forEach((item) => {
      balanceHistory.push(item.endBalance);
      cumulativePaid += item.totalMonthPayment;
      paidHistory.push(cumulativePaid);
      labels.push(String(item.period));
    });

    return {
      data1: balanceHistory, // Outstanding Balance (Line 1)
      data2: paidHistory,    // Total Paid Cumulative (Line 2)
      labels,
    };
  }, [debtResults, simulateExtra, debtPrincipal]);

  // ----------------------------------------------------
  // EXTRAORDINARY & ADDITIONAL ADD HANDLERS
  // ----------------------------------------------------
  const addExtraordinaryPayment = () => {
    const month = parseInt(extraMonthInput, 10);
    const amount = parseFloat(extraAmountInput);
    
    if (isNaN(month) || month <= 0 || isNaN(amount) || amount <= 0) return;
    
    // Avoid duplicates for the same month
    if (debtExtraordinaryList.some(item => item.month === month)) {
      alert("Ya existe una cuota extraordinaria en el mes " + month);
      return;
    }
    
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setDebtExtraordinaryList(prev => [...prev, { month, amount }].sort((a, b) => a.month - b.month));
    setExtraMonthInput('');
    setExtraAmountInput('');
  };

  const removeExtraordinaryPayment = (month) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setDebtExtraordinaryList(prev => prev.filter(item => item.month !== month));
  };

  const addOneTimeAdditionalPayment = () => {
    const month = parseInt(oneTimeMonthInput, 10);
    const amount = parseFloat(oneTimeAmountInput);

    if (isNaN(month) || month <= 0 || isNaN(amount) || amount <= 0) return;

    if (debtOneTimeAddList.some(item => item.month === month)) {
      alert("Ya existe un abono único en el mes " + month);
      return;
    }

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setDebtOneTimeAddList(prev => [...prev, { month, amount }].sort((a, b) => a.month - b.month));
    setOneTimeMonthInput('');
    setOneTimeAmountInput('');
  };

  const removeOneTimeAdditionalPayment = (month) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setDebtOneTimeAddList(prev => prev.filter(item => item.month !== month));
  };

  // Define active color palette based on mode
  const activeColor = appMode === 'investment' ? COLORS.investment : COLORS.debt;
  const activeText = appMode === 'investment' ? COLORS.investmentText : COLORS.debtText;
  const activeGlow = appMode === 'investment' ? COLORS.investmentGlow : COLORS.debtGlow;

  // Menu items
  const menuItems = [
    { 
      label: '📈  Inversiones (Fondos)', 
      value: 'investment',
      description: 'Simula crecimiento de fondos',
    },
    { 
      label: '💳  Deudas (Créditos)', 
      value: 'debt',
      description: 'Calcula amortización de créditos',
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
      
      {/* ====== FIXED HEADER ====== */}
      <View style={styles.fixedHeader}>
        <View style={styles.headerLeft}>
          {/* Hamburger / Menu Button */}
          <TouchableOpacity 
            onPress={() => setMenuVisible(true)} 
            style={styles.menuButton}
            activeOpacity={0.7}
          >
            <View style={styles.hamburgerLine} />
            <View style={[styles.hamburgerLine, { width: 16 }]} />
            <View style={styles.hamburgerLine} />
          </TouchableOpacity>
          
          <View style={styles.headerTitleContainer}>
            <Text style={styles.appTitle}>
              {appMode === 'investment' ? 'Inversiones' : 'Deudas'}
            </Text>
            <View style={[styles.headerModeDot, { backgroundColor: activeColor }]} />
          </View>
        </View>

        <View style={styles.headerRight}>
          {/* Advanced/Basic Toggle Icon */}
          <TouchableOpacity 
            onPress={() => {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              const newMode = calcMode === 'basic' ? 'advanced' : 'basic';
              if (newMode === 'basic') {
                // Reset advanced-only settings to basic defaults
                if (appMode === 'investment') {
                  if (invRateType === 'effective_annual') setInvRateType('nominal_annual');
                  setInvDepositTiming('start');
                } else {
                  if (debtRateType === 'effective_annual') setDebtRateType('nominal_annual');
                  setDebtDurationUnit('months');
                  setDebtExtraordinaryList([]);
                  setExtraMonthInput('');
                  setExtraAmountInput('');
                }
              }
              setCalcMode(newMode);
            }}
            style={[
              styles.modeToggleButton, 
              calcMode === 'advanced' && { backgroundColor: activeGlow, borderColor: activeColor },
            ]}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.modeToggleIcon,
              calcMode === 'advanced' && { color: activeColor },
            ]}>
              ⚙️
            </Text>
            <Text style={[
              styles.modeToggleLabel,
              calcMode === 'advanced' && { color: activeColor },
            ]}>
              {calcMode === 'basic' ? 'Básico' : 'Avanzado'}
            </Text>
          </TouchableOpacity>

          {/* Reset Button */}
          <TouchableOpacity 
            onPress={resetForm} 
            style={styles.resetButton}
            activeOpacity={0.7}
          >
            <Text style={styles.resetButtonText}>🔄</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ====== DROPDOWN MENU MODAL ====== */}
      <Modal
        visible={menuVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <Pressable 
          style={styles.menuOverlay} 
          onPress={() => setMenuVisible(false)}
        >
          <View style={styles.menuDropdown}>
            <Text style={styles.menuHeader}>Calculadora de Intereses</Text>
            <View style={styles.menuDivider} />
            {menuItems.map((item) => {
              const isActive = appMode === item.value;
              return (
                <TouchableOpacity
                  key={item.value}
                  onPress={() => {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                    setAppMode(item.value);
                    setMenuVisible(false);
                  }}
                  style={[
                    styles.menuItem,
                    isActive && { 
                      backgroundColor: appMode === 'investment' ? COLORS.investmentGlow : COLORS.debtGlow,
                      borderColor: isActive ? (item.value === 'investment' ? COLORS.investment : COLORS.debt) : 'transparent',
                    },
                  ]}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.menuItemLabel, 
                    isActive && { color: COLORS.text, fontWeight: '700' },
                  ]}>
                    {item.label}
                  </Text>
                  <Text style={styles.menuItemDesc}>{item.description}</Text>
                  {isActive && (
                    <View style={[styles.menuActiveIndicator, { backgroundColor: item.value === 'investment' ? COLORS.investment : COLORS.debt }]} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      {/* Global Scroll View */}
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ==================================================== */}
        {/* INVESTMENT CALCULATOR VIEW */}
        {/* ==================================================== */}
        {appMode === 'investment' && (
          <View>
            <Card style={styles.inputCard}>
              <View style={styles.row}>
                <CustomInput
                  label="Valor inicial"
                  value={invInitial}
                  onChangeValue={setInvInitial}
                  type="currency"
                  infoTitle="Valor Inicial"
                  infoText="El capital o monto total con el que abres tu fondo de inversión."
                  onPressInfo={triggerInfo}
                />
              </View>

              <View style={styles.row}>
                <CustomInput
                  label={calcMode === 'advanced' ? getInterestLabel(invRateType) : 'Tasa de interés (%)'}
                  value={invRate}
                  onChangeValue={setInvRate}
                  type="percent"
                  infoTitle="Tasa de Interés"
                  infoText="El porcentaje de interés pactado para la inversión. En modo avanzado puedes seleccionar el tipo de tasa."
                  onPressInfo={triggerInfo}
                  style={{ marginRight: SPACING.md }}
                />
                
                {calcMode === 'advanced' ? (
                  <View style={styles.selectorContainer}>
                    <Text style={styles.selectorLabel}>Tipo de tasa</Text>
                    <TabSelector
                      options={[
                        { label: 'E.A.', value: 'effective_annual' },
                        { label: 'N.A.', value: 'nominal_annual' },
                        { label: 'N.M.', value: 'nominal_monthly' },
                      ]}
                      selectedValue={invRateType}
                      onSelect={setInvRateType}
                      activeColor={activeColor}
                      style={styles.inputTabSelector}
                    />
                  </View>
                ) : (
                  <View style={styles.selectorContainer}>
                    <Text style={styles.selectorLabel}>La tasa de interés es</Text>
                    <TabSelector
                      options={[
                        { label: 'Anual', value: 'nominal_annual' },
                        { label: 'Mensual', value: 'nominal_monthly' },
                      ]}
                      selectedValue={invRateType === 'effective_annual' ? 'nominal_annual' : invRateType}
                      onSelect={setInvRateType}
                      activeColor={activeColor}
                      style={styles.inputTabSelector}
                    />
                  </View>
                )}
              </View>

              <View style={styles.row}>
                <CustomInput
                  label="Duración"
                  value={invDuration}
                  onChangeValue={setInvDuration}
                  type="number"
                  infoTitle="Duración"
                  infoText="El plazo total de tiempo en el que se mantendrá la inversión ganando intereses."
                  onPressInfo={triggerInfo}
                  style={{ marginRight: SPACING.md }}
                />
                
                <View style={styles.selectorContainer}>
                  <Text style={styles.selectorLabel}>La duración está en</Text>
                  <TabSelector
                    options={[
                      { label: 'Mes(es)', value: 'months' },
                      { label: 'Año(s)', value: 'years' },
                    ]}
                    selectedValue={invDurationUnit}
                    onSelect={setInvDurationUnit}
                    activeColor={activeColor}
                    style={styles.inputTabSelector}
                  />
                </View>
              </View>

              {/* Advanced Investment Fields */}
              {calcMode === 'advanced' && (
                <View>
                  <View style={styles.divider} />
                  
                  <View style={styles.row}>
                    <CustomInput
                      label="Depósito mensual"
                      value={invMonthlyDeposit}
                      onChangeValue={setInvMonthlyDeposit}
                      type="currency"
                      infoTitle="Depósito Mensual"
                      infoText="El monto fijo que depositas a tu fondo mes a mes de forma constante."
                      onPressInfo={triggerInfo}
                      style={{ marginRight: SPACING.md }}
                    />
                    
                    <View style={styles.selectorContainer}>
                      <Text style={styles.selectorLabel}>Depósitos se hacen en</Text>
                      <TabSelector
                        options={[
                          { label: 'Inicio de mes', value: 'start' },
                          { label: 'Fin de mes', value: 'end' },
                        ]}
                        selectedValue={invDepositTiming}
                        onSelect={setInvDepositTiming}
                        activeColor={activeColor}
                        style={styles.inputTabSelector}
                      />
                    </View>
                  </View>
                </View>
              )}

              <Text style={styles.disclaimer}>
                *Los cálculos del modo básico suponen meses de 30 días y una frecuencia de capitalización mensual.
              </Text>
            </Card>

            {/* Results Card */}
            {investmentResults && (
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Resultados</Text>
                <Card style={[styles.resultsCard, { borderColor: activeColor }]} glowColor={activeGlow}>
                  <View style={styles.resultsMain}>
                    <Text style={styles.resultsMainLabel}>Saldo final:</Text>
                    <Text style={[styles.resultsMainValue, { color: activeColor }]}>
                      {formatCurrency(investmentResults.finalBalance)}
                    </Text>
                  </View>
                  
                  <View style={styles.divider} />
                  
                  <View style={styles.resultsGrid}>
                    <View style={styles.resultsGridCol}>
                      <Text style={styles.gridLabel}>Total invertido:</Text>
                      <Text style={styles.gridValue}>{formatCurrency(investmentResults.totalInvested)}</Text>
                    </View>
                    <View style={styles.resultsGridCol}>
                      <Text style={styles.gridLabel}>Intereses totales recibidos:</Text>
                      <Text style={styles.gridValue}>{formatCurrency(investmentResults.totalInterest)}</Text>
                    </View>
                  </View>
                  
                  <View style={[styles.resultsGrid, { marginTop: SPACING.md }]}>
                    <View style={styles.resultsGridCol}>
                      <Text style={styles.gridLabel}>Depósitos totales:</Text>
                      <Text style={styles.gridValue}>{formatCurrency(investmentResults.totalDeposits)}</Text>
                    </View>
                    <View style={styles.resultsGridCol}>
                      <Text style={styles.gridLabel}>Tasa anual efectiva:</Text>
                      <Text style={styles.gridValue}>{formatPercent(investmentResults.ear, 3)}</Text>
                    </View>
                  </View>
                  
                  <Text style={styles.disclaimerText}>
                    *Todas estas son simulaciones. No base sus inversiones y ahorros de toda la vida en una aplicación de un tipo en Internet.
                  </Text>
                </Card>
              </View>
            )}

            {/* Chart Section */}
            {investmentResults && (
              <View style={styles.sectionContainer}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Evolución</Text>
                  <View style={styles.miniToggleContainer}>
                    <TabSelector
                      options={[
                        { label: 'Por mes', value: 'month' },
                        { label: 'Por año', value: 'year' },
                      ]}
                      selectedValue={invGrouping}
                      onSelect={setInvGrouping}
                      activeColor={activeColor}
                      style={styles.miniTabSelector}
                    />
                  </View>
                </View>
                
                <CustomChart
                  data1={investmentChartData.data1}
                  data2={investmentChartData.data2}
                  labels={investmentChartData.labels}
                  title1="Saldo"
                  title2="Total invertido"
                  accentColor1={activeColor}
                  accentColor2="#ffffff"
                  grouping={invGrouping}
                />
              </View>
            )}

            {/* List breakdown Section */}
            {investmentResults && (
              <View style={styles.sectionContainer}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Detallamiento</Text>
                  <Text style={styles.sectionSubtitle}>
                    {invGrouping === 'year' ? 'Agrupado por Año' : 'Agrupado por Mes'}
                  </Text>
                </View>

                {investmentListItems.map((item) => {
                  const isExpanded = !!expandedItems[item.id];
                  return (
                    <Card key={item.id} style={styles.listItemCard}>
                      <TouchableOpacity 
                        onPress={() => toggleExpand(item.id)}
                        style={styles.listItemHeader}
                        activeOpacity={0.7}
                      >
                        <View>
                          <Text style={styles.listItemTitle}>{item.title}</Text>
                          <View style={styles.listItemRowSummary}>
                            <Text style={styles.listItemSubText}>Saldo: </Text>
                            <Text style={[styles.listItemSubValue, { color: activeColor }]}>
                              {formatCurrency(item.endBalance)}
                            </Text>
                          </View>
                        </View>
                        <Text style={[styles.chevron, isExpanded && styles.chevronRotated]}>
                          ▼
                        </Text>
                      </TouchableOpacity>

                      {isExpanded && (
                        <View style={styles.listItemDetails}>
                          <View style={styles.listItemDetailsRow}>
                            <Text style={styles.detailsLabel}>Saldo inicial:</Text>
                            <Text style={styles.detailsValue}>{formatCurrency(item.startBalance)}</Text>
                          </View>
                          <View style={styles.listItemDetailsRow}>
                            <Text style={styles.detailsLabel}>Depósitos en período:</Text>
                            <Text style={styles.detailsValue}>{formatCurrency(item.deposits)}</Text>
                          </View>
                          <View style={styles.listItemDetailsRow}>
                            <Text style={styles.detailsLabel}>Intereses ganados:</Text>
                            <Text style={[styles.detailsValue, { color: COLORS.success }]}>
                              +{formatCurrency(item.interest)}
                            </Text>
                          </View>
                          <View style={styles.listItemDetailsRow}>
                            <Text style={styles.detailsLabel}>Saldo de cierre:</Text>
                            <Text style={[styles.detailsValue, { fontWeight: '700' }]}>
                              {formatCurrency(item.endBalance)}
                            </Text>
                          </View>
                        </View>
                      )}
                    </Card>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* ==================================================== */}
        {/* DEBT CALCULATOR VIEW */}
        {/* ==================================================== */}
        {appMode === 'debt' && (
          <View>
            <Card style={styles.inputCard}>
              <View style={styles.row}>
                <CustomInput
                  label="Valor de la deuda"
                  value={debtPrincipal}
                  onChangeValue={setDebtPrincipal}
                  type="currency"
                  infoTitle="Monto de Deuda"
                  infoText="El valor neto inicial o saldo principal total que te prestan."
                  onPressInfo={triggerInfo}
                />
              </View>

              <View style={styles.row}>
                <CustomInput
                  label={calcMode === 'advanced' ? getInterestLabel(debtRateType) : 'Tasa de interés (%)'}
                  value={debtRate}
                  onChangeValue={setDebtRate}
                  type="percent"
                  infoTitle="Tasa de Interés"
                  infoText="La tasa de interés que cobra la entidad financiera. En modo avanzado puedes cambiar entre Efectiva Anual, Nominal Anual y Nominal Mensual."
                  onPressInfo={triggerInfo}
                  style={{ marginRight: SPACING.md }}
                />
                {calcMode === 'advanced' ? (
                  <View style={styles.selectorContainer}>
                    <Text style={styles.selectorLabel}>Tipo de tasa</Text>
                    <TabSelector
                      options={[
                        { label: 'E.A.', value: 'effective_annual' },
                        { label: 'N.A.', value: 'nominal_annual' },
                        { label: 'N.M.', value: 'nominal_monthly' },
                      ]}
                      selectedValue={debtRateType}
                      onSelect={setDebtRateType}
                      activeColor={activeColor}
                      style={styles.inputTabSelector}
                    />
                  </View>
                ) : (
                  <CustomInput
                    label={getDebtPlazoLabel()}
                    value={debtInstallments}
                    onChangeValue={setDebtInstallments}
                    type="number"
                    infoTitle="Número de Cuotas"
                    infoText="El plazo programado para amortizar la deuda."
                    onPressInfo={triggerInfo}
                  />
                )}
              </View>

              {/* Advanced: Plazo row with unit selector */}
              {calcMode === 'advanced' && (
                <View style={styles.row}>
                  <CustomInput
                    label={getDebtPlazoLabel()}
                    value={debtInstallments}
                    onChangeValue={setDebtInstallments}
                    type="number"
                    infoTitle="Plazo"
                    infoText="El plazo programado para amortizar la deuda. En modo avanzado puedes elegir meses o años."
                    onPressInfo={triggerInfo}
                    style={{ marginRight: SPACING.md }}
                  />
                  <View style={styles.selectorContainer}>
                    <Text style={styles.selectorLabel}>El plazo está en</Text>
                    <TabSelector
                      options={[
                        { label: 'Mes(es)', value: 'months' },
                        { label: 'Año(s)', value: 'years' },
                      ]}
                      selectedValue={debtDurationUnit}
                      onSelect={setDebtDurationUnit}
                      activeColor={activeColor}
                      style={styles.inputTabSelector}
                    />
                  </View>
                </View>
              )}

              <View style={styles.row}>
                <CustomInput
                  label={debtInsType === 'fixed' ? 'Seguro mensual ($)' : 'Seguro mensual (%)'}
                  value={debtInsValue}
                  onChangeValue={setDebtInsValue}
                  type={debtInsType === 'fixed' ? 'currency' : 'percent'}
                  infoTitle="Seguro Mensual"
                  infoText="Valor cobrado mensualmente. Puede ser fijo (ej. seguro de vida) o un porcentaje del saldo insoluto restante."
                  onPressInfo={triggerInfo}
                  style={{ marginRight: SPACING.md }}
                />
                
                <View style={styles.selectorContainer}>
                  <Text style={styles.selectorLabel}>Tipo de seguro</Text>
                  <TabSelector
                    options={[
                      { label: 'Valor Fijo', value: 'fixed' },
                      { label: '% del Saldo', value: 'percent' },
                    ]}
                    selectedValue={debtInsType}
                    onSelect={(val) => {
                      setDebtInsType(val);
                      setDebtInsValue(val === 'fixed' ? 10000 : 0.05);
                    }}
                    activeColor={activeColor}
                    style={styles.inputTabSelector}
                  />
                </View>
              </View>

              {/* Advanced Debt Settings (Extraordinary Payments) */}
              {calcMode === 'advanced' && (
                <View>
                  <View style={styles.divider} />
                  <Text style={styles.subSectionHeader}>Cuotas Extraordinarias Programadas</Text>
                  <Text style={styles.subSectionDesc}>
                    Cuotas pre-pactadas obligatorias u opcionales que se pagan en meses específicos (ej. primas).
                  </Text>
                  
                  <View style={styles.inlineForm}>
                    <TextInput
                      style={[styles.smallInput, { width: 70 }]}
                      placeholder="Mes (ej: 6)"
                      placeholderTextColor={COLORS.textMuted}
                      value={extraMonthInput}
                      onChangeText={setExtraMonthInput}
                      keyboardType="numeric"
                    />
                    <TextInput
                      style={[styles.smallInput, { flex: 1, marginHorizontal: 8 }]}
                      placeholder="Monto ($)"
                      placeholderTextColor={COLORS.textMuted}
                      value={extraAmountInput}
                      onChangeText={setExtraAmountInput}
                      keyboardType="numeric"
                    />
                    <TouchableOpacity 
                      onPress={addExtraordinaryPayment}
                      style={[styles.addButton, { backgroundColor: activeColor }]}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.addButtonText}>+</Text>
                    </TouchableOpacity>
                  </View>

                  {debtExtraordinaryList.length > 0 && (
                    <View style={styles.chipsContainer}>
                      {debtExtraordinaryList.map((item) => (
                        <View key={item.month} style={styles.chip}>
                          <Text style={styles.chipText}>
                            Mes {item.month}: {formatCurrency(item.amount, false)}
                          </Text>
                          <TouchableOpacity 
                            onPress={() => removeExtraordinaryPayment(item.month)}
                            style={styles.chipDelete}
                          >
                            <Text style={styles.chipDeleteText}>×</Text>
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              )}
            </Card>

            {/* Debt Prepayment Simulation Card */}
            <Card style={[styles.simulationCard, simulateExtra && { borderColor: activeColor }]}>
              <TouchableOpacity 
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setSimulateExtra(!simulateExtra);
                }}
                style={styles.simulationHeader}
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, simulateExtra && { backgroundColor: activeColor, borderColor: activeColor }]}>
                  {simulateExtra && <Text style={styles.checkboxCheck}>✓</Text>}
                </View>
                <View>
                  <Text style={styles.simulationTitle}>Simulador de Abonos Extraordinarios</Text>
                  <Text style={styles.simulationSubtitleText}>
                    Simula cómo reducir intereses haciendo pagos adicionales.
                  </Text>
                </View>
              </TouchableOpacity>

              {simulateExtra && (
                <View style={styles.simulationBody}>
                  <View style={styles.divider} />
                  
                  <View style={styles.row}>
                    <CustomInput
                      label="Abono mensual recurrente"
                      value={debtRecAdd}
                      onChangeValue={setDebtRecAdd}
                      type="currency"
                      infoTitle="Abono Mensual Recurrente"
                      infoText="Monto adicional fijo que pagas voluntariamente cada mes directo al capital."
                      onPressInfo={triggerInfo}
                      style={{ marginRight: SPACING.md }}
                    />
                    
                    <View style={styles.selectorContainer}>
                      <Text style={styles.selectorLabel}>Efecto del abono</Text>
                      <TabSelector
                        options={[
                          { label: 'Reducir Plazo', value: 'reduce_term' },
                          { label: 'Reducir Cuota', value: 'reduce_installment' },
                        ]}
                        selectedValue={debtSimulationType}
                        onSelect={setDebtSimulationType}
                        activeColor={activeColor}
                        style={styles.inputTabSelector}
                      />
                    </View>
                  </View>

                  <View style={styles.divider} />
                  <Text style={styles.subSectionHeader}>Abonos Únicos en Meses Específicos</Text>
                  
                  <View style={styles.inlineForm}>
                    <TextInput
                      style={[styles.smallInput, { width: 70 }]}
                      placeholder="Mes (ej: 3)"
                      placeholderTextColor={COLORS.textMuted}
                      value={oneTimeMonthInput}
                      onChangeText={setOneTimeMonthInput}
                      keyboardType="numeric"
                    />
                    <TextInput
                      style={[styles.smallInput, { flex: 1, marginHorizontal: 8 }]}
                      placeholder="Monto ($)"
                      placeholderTextColor={COLORS.textMuted}
                      value={oneTimeAmountInput}
                      onChangeText={oneTimeAmountInput => setOneTimeAmountInput(oneTimeAmountInput)}
                      keyboardType="numeric"
                    />
                    <TouchableOpacity 
                      onPress={addOneTimeAdditionalPayment}
                      style={[styles.addButton, { backgroundColor: activeColor }]}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.addButtonText}>+</Text>
                    </TouchableOpacity>
                  </View>

                  {debtOneTimeAddList.length > 0 && (
                    <View style={styles.chipsContainer}>
                      {debtOneTimeAddList.map((item) => (
                        <View key={item.month} style={styles.chip}>
                          <Text style={styles.chipText}>
                            Mes {item.month}: {formatCurrency(item.amount, false)}
                          </Text>
                          <TouchableOpacity 
                            onPress={() => removeOneTimeAdditionalPayment(item.month)}
                            style={styles.chipDelete}
                          >
                            <Text style={styles.chipDeleteText}>×</Text>
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              )}
            </Card>

            {/* Debt Results Card */}
            {debtResults && (
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Resultados</Text>
                
                {/* comparative highlight */}
                {simulateExtra && (
                  <Card style={[styles.savingsCard, { backgroundColor: activeGlow, borderColor: activeColor }]}>
                    <Text style={styles.savingsTitle}>¡Ahorro Estimado!</Text>
                    <View style={styles.savingsRow}>
                      <View style={styles.savingsItem}>
                        <Text style={styles.savingsLabel}>En intereses:</Text>
                        <Text style={[styles.savingsValue, { color: activeColor }]}>
                          {formatCurrency(debtResults.interestSaved)}
                        </Text>
                      </View>
                      {debtSimulationType === 'reduce_term' && (
                        <View style={styles.savingsItem}>
                          <Text style={styles.savingsLabel}>Tiempo ahorrado:</Text>
                          <Text style={[styles.savingsValue, { color: activeColor }]}>
                            {debtResults.monthsSaved} meses
                          </Text>
                        </View>
                      )}
                    </View>
                  </Card>
                )}

                <Card style={styles.resultsCard}>
                  <View style={styles.resultsMain}>
                    <Text style={styles.resultsMainLabel}>
                      {simulateExtra && debtSimulationType === 'reduce_installment' 
                        ? 'Cuota base original / nueva:' 
                        : 'Cuota base mensual:'}
                    </Text>
                    <Text style={[styles.resultsMainValue, { color: activeColor }]}>
                      {simulateExtra && debtSimulationType === 'reduce_installment'
                        ? `${formatCurrency(debtResults.original.monthlyInstallment)} / ${formatCurrency(debtResults.simulated.monthlyInstallment)}`
                        : formatCurrency(debtResults.original.monthlyInstallment)}
                    </Text>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.resultsGrid}>
                    <View style={styles.resultsGridCol}>
                      <Text style={styles.gridLabel}>Total Intereses Original:</Text>
                      <Text style={styles.gridValue}>{formatCurrency(debtResults.original.totalInterest)}</Text>
                    </View>
                    <View style={styles.resultsGridCol}>
                      <Text style={styles.gridLabel}>Total Intereses Simulado:</Text>
                      <Text style={[styles.gridValue, simulateExtra && { color: COLORS.success }]}>
                        {formatCurrency(debtResults.simulated.totalInterest)}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.resultsGrid, { marginTop: SPACING.md }]}>
                    <View style={styles.resultsGridCol}>
                      <Text style={styles.gridLabel}>Total Pagado Original:</Text>
                      <Text style={styles.gridValue}>{formatCurrency(debtResults.original.totalPaid)}</Text>
                    </View>
                    <View style={styles.resultsGridCol}>
                      <Text style={styles.gridLabel}>Total Pagado Simulado:</Text>
                      <Text style={[styles.gridValue, simulateExtra && { color: COLORS.success }]}>
                        {formatCurrency(debtResults.simulated.totalPaid)}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.resultsGrid, { marginTop: SPACING.md }]}>
                    <View style={styles.resultsGridCol}>
                      <Text style={styles.gridLabel}>Cuotas pagadas:</Text>
                      <Text style={styles.gridValue}>
                        {simulateExtra 
                          ? `${debtResults.simulated.duration} de ${debtResults.original.duration} meses`
                          : `${debtResults.original.duration} meses`}
                      </Text>
                    </View>
                    <View style={styles.resultsGridCol}>
                      <Text style={styles.gridLabel}>Total Seguros pagados:</Text>
                      <Text style={styles.gridValue}>
                        {formatCurrency(simulateExtra ? debtResults.simulated.totalInsurance : debtResults.original.totalInsurance)}
                      </Text>
                    </View>
                  </View>
                </Card>
              </View>
            )}

            {/* Debt Amortization Chart */}
            {debtResults && (
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Evolución del Saldo</Text>
                <CustomChart
                  data1={debtChartData.data1}
                  data2={debtChartData.data2}
                  labels={debtChartData.labels}
                  title1="Saldo pendiente"
                  title2="Total pagado"
                  accentColor1={activeColor}
                  accentColor2="#ffffff"
                  grouping="month"
                />
              </View>
            )}

            {/* Amortization Table */}
            {debtResults && (
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Tabla de Amortización</Text>
                
                {(simulateExtra ? debtResults.simulated.schedule : debtResults.original.schedule).map((item) => {
                  const id = `debt-cuota-${item.period}`;
                  const isExpanded = !!expandedItems[id];
                  
                  return (
                    <Card key={item.period} style={styles.listItemCard}>
                      <TouchableOpacity 
                        onPress={() => toggleExpand(id)}
                        style={styles.listItemHeader}
                        activeOpacity={0.7}
                      >
                        <View>
                          <Text style={styles.listItemTitle}>Cuota {item.period}</Text>
                          <View style={styles.listItemRowSummary}>
                            <Text style={styles.listItemSubText}>Pago mensual: </Text>
                            <Text style={[styles.listItemSubValue, { color: activeColor }]}>
                              {formatCurrency(item.totalMonthPayment)}
                            </Text>
                          </View>
                        </View>
                        <Text style={[styles.chevron, isExpanded && styles.chevronRotated]}>
                          ▼
                        </Text>
                      </TouchableOpacity>

                      {isExpanded && (
                        <View style={styles.listItemDetails}>
                          <View style={styles.listItemDetailsRow}>
                            <Text style={styles.detailsLabel}>Saldo inicial:</Text>
                            <Text style={styles.detailsValue}>{formatCurrency(item.startBalance)}</Text>
                          </View>
                          <View style={styles.listItemDetailsRow}>
                            <Text style={styles.detailsLabel}>Abono a capital:</Text>
                            <Text style={styles.detailsValue}>{formatCurrency(item.principalPaid)}</Text>
                          </View>
                          <View style={styles.listItemDetailsRow}>
                            <Text style={styles.detailsLabel}>Intereses del mes:</Text>
                            <Text style={[styles.detailsValue, { color: COLORS.danger }]}>
                              {formatCurrency(item.interest)}
                            </Text>
                          </View>
                          <View style={styles.listItemDetailsRow}>
                            <Text style={styles.detailsLabel}>Seguro:</Text>
                            <Text style={styles.detailsValue}>{formatCurrency(item.insurance)}</Text>
                          </View>
                          {item.extraordinaryAmount > 0 && (
                            <View style={styles.listItemDetailsRow}>
                              <Text style={styles.detailsLabel}>Cuota extraordinaria:</Text>
                              <Text style={[styles.detailsValue, { color: COLORS.success, fontWeight: '700' }]}>
                                {formatCurrency(item.extraordinaryAmount)}
                              </Text>
                            </View>
                          )}
                          {item.additionalAmount > 0 && (
                            <View style={styles.listItemDetailsRow}>
                              <Text style={styles.detailsLabel}>Abono capital extra:</Text>
                              <Text style={[styles.detailsValue, { color: COLORS.success, fontWeight: '700' }]}>
                                {formatCurrency(item.additionalAmount)}
                              </Text>
                            </View>
                          )}
                          <View style={styles.listItemDetailsRow}>
                            <Text style={styles.detailsLabel}>Saldo restante:</Text>
                            <Text style={[styles.detailsValue, { fontWeight: '700' }]}>
                              {formatCurrency(item.endBalance)}
                            </Text>
                          </View>
                        </View>
                      )}
                    </Card>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Helper Information Modal */}
      <InfoModal
        visible={infoModalVisible}
        title={infoModalTitle}
        text={infoModalText}
        onClose={() => setInfoModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  // ========== FIXED HEADER ==========
  fixedHeader: {
    height: HEADER_HEIGHT + STATUS_BAR_HEIGHT,
    paddingTop: STATUS_BAR_HEIGHT,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    zIndex: 100,
    // Subtle shadow
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuButton: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
    gap: 4,
  },
  hamburgerLine: {
    width: 18,
    height: 2,
    backgroundColor: COLORS.textSecondary,
    borderRadius: 1,
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  appTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerModeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modeToggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  modeToggleIcon: {
    fontSize: 14,
  },
  modeToggleLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  resetButton: {
    width: 36,
    height: 36,
    backgroundColor: COLORS.surfaceLight,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resetButtonText: {
    fontSize: 14,
  },

  // ========== DROPDOWN MENU ==========
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-start',
  },
  menuDropdown: {
    marginTop: Platform.OS === 'ios' ? 90 : 50,
    marginHorizontal: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: SPACING.lg,
    // Shadow
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.5,
        shadowRadius: 16,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  menuHeader: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: SPACING.sm,
  },
  menuDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  menuItem: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.xs,
    borderWidth: 1,
    borderColor: 'transparent',
    position: 'relative',
    overflow: 'hidden',
  },
  menuItemLabel: {
    color: COLORS.textSecondary,
    fontSize: 15,
    fontWeight: '500',
  },
  menuItemDesc: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  menuActiveIndicator: {
    position: 'absolute',
    left: 0,
    top: 8,
    bottom: 8,
    width: 3,
    borderRadius: 2,
  },

  // ========== SCROLL CONTENT ==========
  scrollContainer: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  inputCard: {
    marginBottom: SPACING.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  selectorContainer: {
    flex: 1,
    marginBottom: SPACING.md,
    minWidth: 140,
  },
  selectorLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: SPACING.xs,
  },
  inputTabSelector: {
    height: 48,
    padding: 2,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.lg,
  },
  disclaimer: {
    color: COLORS.textMuted,
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 14,
    marginTop: SPACING.xs,
  },
  sectionContainer: {
    marginTop: SPACING.xl,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: SPACING.sm,
  },
  sectionSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  resultsCard: {
    padding: SPACING.xl,
  },
  resultsMain: {
    alignItems: 'center',
    marginVertical: SPACING.sm,
  },
  resultsMainLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: SPACING.xs,
  },
  resultsMainValue: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -1,
  },
  resultsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  resultsGridCol: {
    flex: 1,
  },
  gridLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginBottom: 2,
  },
  gridValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  disclaimerText: {
    color: COLORS.textMuted,
    fontSize: 9,
    textAlign: 'center',
    marginTop: SPACING.xl,
    lineHeight: 12,
  },
  listItemCard: {
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  listItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listItemTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  listItemRowSummary: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listItemSubText: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  listItemSubValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  chevron: {
    color: COLORS.textMuted,
    fontSize: 10,
  },
  chevronRotated: {
    transform: [{ rotate: '180deg' }],
  },
  listItemDetails: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  listItemDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  detailsLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  detailsValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '500',
  },
  // Debt styles
  subSectionHeader: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  subSectionDesc: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginBottom: SPACING.md,
  },
  inlineForm: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  smallInput: {
    height: 40,
    backgroundColor: COLORS.surfaceLight,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.sm,
    color: COLORS.text,
    fontSize: 13,
    paddingHorizontal: SPACING.sm,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: 'bold',
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: SPACING.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceLight,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.round,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
    paddingVertical: 4,
    marginRight: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  chipText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '600',
  },
  chipDelete: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceActive,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },
  chipDeleteText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: -2,
  },
  simulationCard: {
    borderColor: COLORS.border,
    borderWidth: 1,
  },
  simulationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: COLORS.textMuted,
    marginRight: SPACING.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxCheck: {
    color: COLORS.background,
    fontSize: 11,
    fontWeight: 'bold',
  },
  simulationTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  simulationSubtitleText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  simulationBody: {
    marginTop: 0,
  },
  savingsCard: {
    borderWidth: 1,
    padding: SPACING.md,
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  savingsTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: SPACING.xs,
  },
  savingsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 4,
  },
  savingsItem: {
    alignItems: 'center',
  },
  savingsLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginBottom: 2,
  },
  savingsValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  miniToggleContainer: {
    width: 140,
  },
  miniTabSelector: {
    padding: 2,
  },
});
