import React from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity } from 'react-native';
import { COLORS, BORDER_RADIUS, SPACING } from '../styles/theme';
import { formatCurrency, formatPercent } from '../utils/helpers';

export default function CustomInput({
  label,
  value,
  onChangeValue,
  placeholder = '0',
  type = 'number', // 'currency' | 'percent' | 'number'
  infoTitle,
  infoText,
  onPressInfo,
  editable = true,
  suffix,
  style,
}) {
  
  // Format the display value inside the input
  const getDisplayValue = () => {
    if (value === undefined || value === null || value === '') return '';
    
    if (type === 'currency') {
      // Show integer currency for typing clarity, or include decimals if they exist
      const num = Number(value);
      if (isNaN(num)) return '';
      return num.toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      });
    }
    
    if (type === 'percent') {
      return String(value);
    }
    
    return String(value);
  };

  const handleTextChange = (text) => {
    if (!onChangeValue) return;

    // If empty
    if (text === '') {
      onChangeValue(0);
      return;
    }

    // Strip characters based on type
    if (type === 'currency') {
      // Remove everything except numbers
      const clean = text.replace(/[^0-9]/g, '');
      const parsed = parseInt(clean, 10);
      onChangeValue(isNaN(parsed) ? 0 : parsed);
    } else if (type === 'percent') {
      // Allow one decimal point
      let clean = text.replace(/[^0-9.]/g, '');
      const parts = clean.split('.');
      if (parts.length > 2) {
        clean = parts[0] + '.' + parts.slice(1).join('');
      }
      // Remove leading zeros (but keep "0." for decimals like 0.5)
      if (parts[0].length > 1) {
        parts[0] = parts[0].replace(/^0+/, '') || '0';
        clean = parts.join('.');
      }
      onChangeValue(clean);
    } else {
      // Raw integer/number
      const clean = text.replace(/[^0-9]/g, '');
      const parsed = parseInt(clean, 10);
      onChangeValue(isNaN(parsed) ? 0 : parsed);
    }
  };

  return (
    <View style={[styles.container, style]}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        {onPressInfo && (infoTitle || infoText) && (
          <TouchableOpacity 
            onPress={() => onPressInfo(infoTitle, infoText)}
            style={styles.infoButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.infoText}>i</Text>
          </TouchableOpacity>
        )}
      </View>
      
      <View style={[styles.inputWrapper, !editable && styles.disabledWrapper]}>
        {type === 'currency' && <Text style={styles.prefix}>$</Text>}
        
        <TextInput
          style={[styles.input, !editable && styles.disabledInput]}
          value={getDisplayValue()}
          onChangeText={handleTextChange}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          keyboardType="numeric"
          editable={editable}
        />
        
        {type === 'percent' && <Text style={styles.suffix}>%</Text>}
        {suffix && type !== 'percent' && <Text style={styles.suffix}>{suffix}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
    flex: 1,
    minWidth: 140,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  infoButton: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: SPACING.xs,
    borderColor: COLORS.border,
    borderWidth: 1,
  },
  infoText: {
    color: COLORS.textSecondary,
    fontSize: 9,
    fontWeight: 'bold',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    height: 48,
  },
  disabledWrapper: {
    backgroundColor: 'rgba(25, 25, 30, 0.5)',
    borderColor: 'rgba(36, 36, 43, 0.5)',
  },
  prefix: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
    marginRight: 4,
  },
  suffix: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 4,
  },
  input: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
    padding: 0, // Reset default Android paddings
  },
  disabledInput: {
    color: COLORS.textMuted,
  },
});
