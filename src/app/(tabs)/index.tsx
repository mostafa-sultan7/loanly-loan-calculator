import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, DateField, Divider, Screen, SectionHeader, SegmentedControl, SelectField, TextField } from '@/components/ui';
import { getCalculation } from '@/db/repositories';
import { calculateLoan, FREQUENCY_LABEL, parseRate, validateLoan, type InterestType, type LoanInput, type PaymentFrequency, type ValidationErrors } from '@/features/loan';
import { encodeLoan } from '@/features/params';
import { useCurrency } from '@/hooks/useSettings';
import { todayKey } from '@/lib/date';
import { formatMoney, parseAmount, toInputString } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';

type Unit = 'years' | 'months';

export default function Calculator() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { currency, code } = useCurrency();
  const { loadId } = useLocalSearchParams<{ loadId?: string }>();
  const [editingId, setEditingId] = useState<string | undefined>();
  const [editingName, setEditingName] = useState<string | undefined>();
  const [principal, setPrincipal] = useState('');
  const [down, setDown] = useState('');
  const [rate, setRate] = useState('');
  const [duration, setDuration] = useState('');
  const [unit, setUnit] = useState<Unit>('years');
  const [type, setType] = useState<InterestType>('reducing');
  const [frequency, setFrequency] = useState<PaymentFrequency>('monthly');
  const [extra, setExtra] = useState('');
  const [start, setStart] = useState(todayKey());
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!loadId) return;
    getCalculation(db, loadId).then((c) => {
      if (!c) return;
      setEditingId(c.id);
      setEditingName(c.name);
      setPrincipal(toInputString(c.principal, currency.decimals));
      setDown(c.downPayment ? toInputString(c.downPayment, currency.decimals) : '');
      setRate(String(c.annualInterestRate));
      if (c.durationMonths % 12 === 0) {
        setDuration(String(c.durationMonths / 12));
        setUnit('years');
      } else {
        setDuration(String(c.durationMonths));
        setUnit('months');
      }
      setType(c.interestType);
      setFrequency(c.paymentFrequency);
      setExtra(c.extraPayment ? toInputString(c.extraPayment, currency.decimals) : '');
      setStart(c.startDate);
    });
  }, [db, loadId, currency.decimals]);

  const parsed = useMemo(() => {
    const p = parseAmount(principal, currency.decimals);
    const d = down.trim() ? parseAmount(down, currency.decimals) : 0;
    const r = parseRate(rate);
    const dur = /^\d+$/.test(duration.trim()) ? Number(duration) : NaN;
    const x = extra.trim() ? parseAmount(extra, currency.decimals) : 0;
    const input: LoanInput = {
      principal: p ?? 0,
      downPayment: d ?? -1,
      annualRate: r ?? NaN,
      durationMonths: unit === 'years' ? dur * 12 : dur,
      interestType: type,
      frequency,
      extraPayment: type === 'reducing' ? (x ?? -1) : 0,
      startDate: start,
    };
    const errs = validateLoan(input);
    if (p === null && principal.trim()) errs.principal = 'Enter a valid amount.';
    if (r === null && rate.trim()) errs.annualRate = 'Enter a rate like 7.5';
    return { input, errs };
  }, [principal, down, rate, duration, unit, type, frequency, extra, start, currency.decimals]);

  const preview = Object.keys(parsed.errs).length === 0 ? calculateLoan(parsed.input) : null;

  const onCalculate = () => {
    setTouched(true);
    setErrors(parsed.errs);
    if (Object.keys(parsed.errs).length) return;
    router.push({ pathname: '/results', params: { q: encodeLoan(parsed.input, code), savedId: editingId ?? '', savedName: editingName ?? '' } });
  };

  const reset = () => {
    setEditingId(undefined);
    setEditingName(undefined);
    setPrincipal('');
    setDown('');
    setRate('');
    setDuration('');
    setExtra('');
    setType('reducing');
    setFrequency('monthly');
    setStart(todayKey());
    setErrors({});
    setTouched(false);
    router.setParams({ loadId: undefined });
  };

  const e = touched ? parsed.errs : errors;

  return (
    <Screen bottomInset={false} footer={<Button title="Calculate" icon="calculator" size="lg" onPress={onCalculate} />}>
      {editingName ? (
        <Card tone="alt">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <AppText variant="label">Editing “{editingName}”</AppText>
            <Button title="New" size="sm" variant="ghost" onPress={reset} />
          </View>
        </Card>
      ) : null}
      <TextField label="Loan amount" value={principal} onChangeText={setPrincipal} keyboardType="decimal-pad" prefix={currency.symbol} placeholder="e.g. 25,000" error={e.principal} />
      <TextField label="Annual interest rate" value={rate} onChangeText={setRate} keyboardType="decimal-pad" suffix="%" placeholder="e.g. 7.5" error={e.annualRate} />
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
        <TextField containerStyle={{ flex: 1 }} label="Duration" value={duration} onChangeText={setDuration} keyboardType="number-pad" placeholder={unit === 'years' ? 'e.g. 5' : 'e.g. 60'} error={e.durationMonths} />
        <View style={{ width: 170, paddingTop: 22 }}>
          <SegmentedControl value={unit} onChange={setUnit} options={[{ value: 'years', label: 'Years' }, { value: 'months', label: 'Months' }]} />
        </View>
      </View>

      <SectionHeader title="Loan details" actionLabel="How it works" onAction={() => router.push('/assumptions')} />
      <SegmentedControl
        label="Interest type"
        value={type}
        onChange={setType}
        options={[
          { value: 'reducing', label: 'Reducing balance' },
          { value: 'flat', label: 'Flat rate' },
        ]}
      />
      <AppText variant="caption" tone="muted">
        {type === 'reducing'
          ? 'Interest is charged on the remaining balance, so it falls as you repay. Most mortgages and car loans work this way.'
          : 'Interest is charged on the original amount for the whole term. The effective rate is much higher than the quoted rate.'}
      </AppText>
      <SelectField label="Payment frequency" value={frequency} onChange={setFrequency} options={(Object.keys(FREQUENCY_LABEL) as PaymentFrequency[]).map((f) => ({ value: f, label: FREQUENCY_LABEL[f] }))} />
      <TextField label="Down payment (optional)" value={down} onChangeText={setDown} keyboardType="decimal-pad" prefix={currency.symbol} placeholder="0" error={e.downPayment} />
      {type === 'reducing' ? (
        <TextField
          label={`Extra payment per ${frequency === 'monthly' ? 'month' : frequency === 'quarterly' ? 'quarter' : frequency === 'weekly' ? 'week' : 'period'} (optional)`}
          value={extra}
          onChangeText={setExtra}
          keyboardType="decimal-pad"
          prefix={currency.symbol}
          placeholder="0"
          error={e.extraPayment}
          helper="Goes straight to principal and shortens the loan."
        />
      ) : null}
      <DateField label="Loan start date" value={start} onChange={setStart} />

      {preview ? (
        <Card tone="alt">
          <AppText variant="caption" tone="muted">
            Estimated {FREQUENCY_LABEL[frequency].toLowerCase()} installment
          </AppText>
          <AppText variant="title" color={colors.primary}>
            {formatMoney(preview.installment, code)}
          </AppText>
          <Divider />
          <AppText variant="caption" tone="muted" style={{ marginTop: 6 }}>
            Total interest {formatMoney(preview.totalInterest, code)} · total cost {formatMoney(preview.totalCost, code)}
          </AppText>
        </Card>
      ) : null}
    </Screen>
  );
}
