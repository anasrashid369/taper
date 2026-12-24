import { describe, expect, it } from 'vitest';
import type { Advice } from '@taper/core';
import { actCountLabel, displayText, splitReview } from '@/app/(app)/today/today-model';

const a = (id: string, severity: Advice['severity']): Advice => ({ id, severity, title: id, body: '' });

describe('splitReview', () => {
  it('counts only what asks for action, most urgent first', () => {
    expect(splitReview([])).toEqual({ actionable: [], onTrack: [] });
    const one = splitReview([a('scale-ok', 'good'), a('sleep', 'watch')]);
    expect(one.actionable.map((x) => x.id)).toEqual(['sleep']);
    expect(one.onTrack.map((x) => x.id)).toEqual(['scale-ok']);
    const many = splitReview([a('sleep', 'watch'), a('form-up', 'good'), a('kcal-up', 'act'), a('volume', 'watch'), a('add-weight', 'act')]);
    expect(many.actionable.map((x) => x.id)).toEqual(['kcal-up', 'add-weight', 'sleep', 'volume']);
  });

  it('says the count in words', () => {
    expect(actCountLabel(0)).toBe('Nothing to act on today.');
    expect(actCountLabel(1)).toBe('1 thing to act on.');
    expect(actCountLabel(4)).toBe('4 things to act on.');
  });
});

describe('displayText', () => {
  it('does not call a loss or a flat scale "gaining"', () => {
    expect(displayText('Gaining -0.01 kg a week: under the plan')).toBe('Not gaining (−0.01 kg a week): under the plan');
    expect(displayText('Gaining +0.00 kg a week: under the plan')).toBe('Not gaining (0.00 kg a week): under the plan');
    expect(displayText('Gaining -0.00 kg a week: under the plan')).toBe('Not gaining (0.00 kg a week): under the plan');
  });

  it('leaves real gains and other text alone', () => {
    expect(displayText('Gaining +0.21 kg a week: on plan')).toBe('Gaining +0.21 kg a week: on plan');
    expect(displayText('Gaining fast: +0.60 kg a week')).toBe('Gaining fast: +0.60 kg a week');
    expect(displayText('Expect 0.5-1% a week')).toBe('Expect 0.5-1% a week');
  });

  it('says "no change" instead of a signed zero, and does not move from a weight to itself', () => {
    expect(displayText('Scale is on plan: +0.00 kg a week')).toBe('Scale is on plan: no change in weight');
    expect(displayText('Weight loss has stalled: -0.00 kg a week')).toBe('Weight loss has stalled: no change in weight');
    expect(displayText('Your 7-day average went from 75 to 75 kg over two weeks.')).toBe('Your 7-day average stayed at 75 kg over two weeks.');
    expect(displayText('went from 75 to 75.4 kg')).toBe('went from 75 to 75.4 kg');
    expect(displayText('went from 75.4 to 75 kg')).toBe('went from 75.4 to 75 kg');
    expect(displayText('the expected range (0.00-0.15 kg a week)')).toBe('the expected range (0.00-0.15 kg a week)');
  });

  it('uses a true minus sign for negative numbers', () => {
    expect(displayText('Losing slowly: -0.12 kg a week')).toBe('Losing slowly: −0.12 kg a week');
    expect(displayText('(-3 cm)')).toBe('(−3 cm)');
  });
});
