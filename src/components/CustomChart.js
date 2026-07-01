import React, { useState } from 'react';
import { StyleSheet, Text, View, Dimensions } from 'react-native';
import Svg, { Path, Circle, Line, Rect, Text as SvgText, Defs, LinearGradient, Stop } from 'react-native-svg';
import { COLORS, BORDER_RADIUS, SPACING } from '../styles/theme';
import { formatCurrency } from '../utils/helpers';

export default function CustomChart({
  data1 = [], // e.g. Final Balance history
  data2 = [], // e.g. Total Invested history
  labels = [], // e.g. Years or Months ['0', '1', '2']
  title1 = 'Saldo',
  title2 = 'Invertido',
  accentColor1 = COLORS.investment,
  accentColor2 = '#ffffff',
  grouping = 'year', // 'month' | 'year'
}) {
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [chartWidth, setChartWidth] = useState(Dimensions.get('window').width - SPACING.lg * 4);
  const chartHeight = 160;
  
  // Margins
  const paddingLeft = 85;
  const paddingRight = 15;
  const paddingTop = 15;
  const paddingBottom = 25;

  const drawableWidth = chartWidth - paddingLeft - paddingRight;
  const drawableHeight = chartHeight - paddingTop - paddingBottom;

  if (data1.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Sin datos suficientes para graficar</Text>
      </View>
    );
  }

  // Calculate scales
  const allValues = [...data1, ...data2];
  const maxVal = Math.max(...allValues, 1);
  const minVal = 0; // Baseline at 0 matches screenshots
  const valRange = maxVal - minVal;

  const getX = (index) => {
    if (data1.length <= 1) return paddingLeft;
    return paddingLeft + (index / (data1.length - 1)) * drawableWidth;
  };

  const getY = (val) => {
    if (valRange === 0) return paddingTop + drawableHeight;
    return paddingTop + drawableHeight - ((val - minVal) / valRange) * drawableHeight;
  };

  // Generate gridlines
  const gridLines = [0, 0.33, 0.66, 1];

  // Generate paths
  const createPath = (data) => {
    if (data.length === 0) return '';
    let path = `M ${getX(0)} ${getY(data[0])}`;
    for (let i = 1; i < data.length; i++) {
      path += ` L ${getX(i)} ${getY(data[i])}`;
    }
    return path;
  };

  const path1 = createPath(data1);
  const path2 = createPath(data2);

  // Touch handlers
  const handleTouch = (event) => {
    const touchX = event.nativeEvent.locationX;
    // Find nearest point
    let nearestIdx = 0;
    let minDiff = Infinity;
    
    for (let i = 0; i < data1.length; i++) {
      const px = getX(i);
      const diff = Math.abs(px - touchX);
      if (diff < minDiff) {
        minDiff = diff;
        nearestIdx = i;
      }
    }
    
    setSelectedIndex(nearestIdx);
  };

  const handleTouchEnd = () => {
    // Keep the selection or clear it. Let's keep it visible so user can read it,
    // or clear it if they touch elsewhere. Let's just keep the last selected point.
  };

  const activeIndex = selectedIndex !== null ? selectedIndex : data1.length - 1;

  return (
    <View 
      style={styles.container}
      onLayout={(e) => setChartWidth(e.nativeEvent.layout.width)}
    >
      <View style={styles.legendContainer}>
        <View style={styles.legendItem}>
          <View style={[styles.legendIndicator, { backgroundColor: accentColor1 }]} />
          <Text style={styles.legendLabel}>{title1}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendIndicator, { backgroundColor: accentColor2 }]} />
          <Text style={styles.legendLabel}>{title2}</Text>
        </View>
      </View>

      <View 
        onTouchStart={handleTouch}
        onTouchMove={handleTouch}
        onTouchEnd={handleTouchEnd}
      >
        <Svg width={chartWidth} height={chartHeight}>
          <Defs>
            <LinearGradient id="grad1" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={accentColor1} stopOpacity="0.2" />
              <Stop offset="100%" stopColor={accentColor1} stopOpacity="0.0" />
            </LinearGradient>
          </Defs>

          {/* Grid lines & Y labels */}
          {gridLines.map((ratio, idx) => {
            const y = paddingTop + ratio * drawableHeight;
            const val = maxVal - ratio * valRange;
            return (
              <React.Fragment key={idx}>
                <Line
                  x1={paddingLeft}
                  y1={y}
                  x2={chartWidth - paddingRight}
                  y2={y}
                  stroke={COLORS.border}
                  strokeWidth="1"
                />
                <SvgText
                  x={paddingLeft - 8}
                  y={y + 4}
                  fill={COLORS.textSecondary}
                  fontSize="10"
                  textAnchor="end"
                >
                  {formatCurrency(val, false)}
                </SvgText>
              </React.Fragment>
            );
          })}

          {/* Bottom X Labels */}
          {labels.map((label, idx) => {
            // Render labels for first, middle, and last to avoid clutter
            const isLabelVisible = 
              labels.length <= 6 || 
              idx === 0 || 
              idx === labels.length - 1 || 
              idx === Math.floor(labels.length / 2);

            if (!isLabelVisible) return null;

            return (
              <SvgText
                key={idx}
                x={getX(idx)}
                y={chartHeight - 6}
                fill={COLORS.textSecondary}
                fontSize="10"
                textAnchor="middle"
              >
                {label}
              </SvgText>
            );
          })}

          {/* Filled Area under Line 1 */}
          {data1.length > 0 && (
            <Path
              d={`${path1} L ${getX(data1.length - 1)} ${getY(0)} L ${getX(0)} ${getY(0)} Z`}
              fill="url(#grad1)"
            />
          )}

          {/* Line 2 (Total Invertido / Pagado) */}
          <Path
            d={path2}
            fill="none"
            stroke={accentColor2}
            strokeWidth="2.5"
            strokeDasharray="4 2"
          />

          {/* Line 1 (Saldo) */}
          <Path
            d={path1}
            fill="none"
            stroke={accentColor1}
            strokeWidth="3"
          />

          {/* Active Highlight Line & Dots */}
          {activeIndex !== null && activeIndex < data1.length && (
            <>
              {/* Vertical dotted track */}
              <Line
                x1={getX(activeIndex)}
                y1={paddingTop}
                x2={getX(activeIndex)}
                y2={paddingTop + drawableHeight}
                stroke={COLORS.borderLight}
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              
              {/* Circle on Line 2 */}
              <Circle
                cx={getX(activeIndex)}
                cy={getY(data2[activeIndex])}
                r="4"
                fill={accentColor2}
              />

              {/* Glowing Circle on Line 1 */}
              <Circle
                cx={getX(activeIndex)}
                cy={getY(data1[activeIndex])}
                r="6"
                fill={accentColor1}
                stroke={COLORS.background}
                strokeWidth="2"
              />
            </>
          )}
        </Svg>
      </View>

      {/* Interactive Tooltip Card */}
      {activeIndex !== null && activeIndex < data1.length && (
        <View style={styles.tooltipContainer}>
          <Text style={styles.tooltipTitle}>
            {grouping === 'year' ? `Año ${labels[activeIndex]}` : `Mes ${labels[activeIndex]}`}
          </Text>
          <View style={styles.tooltipRows}>
            <View style={styles.tooltipRow}>
              <View style={[styles.tooltipDot, { backgroundColor: accentColor1 }]} />
              <Text style={styles.tooltipLabel}>{title1}: </Text>
              <Text style={styles.tooltipValue}>{formatCurrency(data1[activeIndex])}</Text>
            </View>
            <View style={styles.tooltipRow}>
              <View style={[styles.tooltipDot, { backgroundColor: accentColor2 }]} />
              <Text style={styles.tooltipLabel}>{title2}: </Text>
              <Text style={styles.tooltipValue}>{formatCurrency(data2[activeIndex])}</Text>
            </View>
          </View>
        </View>
      )}

      <Text style={styles.chartHint}>Toque el gráfico para obtener más información.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: SPACING.md,
    backgroundColor: 'transparent',
    alignItems: 'stretch',
  },
  emptyContainer: {
    height: 160,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: COLORS.border,
    borderWidth: 1,
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: SPACING.sm,
    paddingRight: SPACING.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: SPACING.lg,
  },
  legendIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '500',
  },
  tooltipContainer: {
    backgroundColor: COLORS.surfaceLight,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    marginTop: SPACING.sm,
  },
  tooltipTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  tooltipRows: {
    flexDirection: 'column',
  },
  tooltipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
  },
  tooltipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  tooltipLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  tooltipValue: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '600',
  },
  chartHint: {
    color: COLORS.textMuted,
    fontSize: 10,
    textAlign: 'center',
    marginTop: SPACING.sm,
    fontStyle: 'italic',
  },
});
