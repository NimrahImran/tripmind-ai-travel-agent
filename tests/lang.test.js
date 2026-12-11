import { describe, expect, it } from 'vitest';
import { askedLanguage } from '../src/lib/lang.js';
import { validateRequest } from '../api/_lib/validate.js';
import { parseNewTrip } from '../api/_lib/prompts.js';

describe('reply language from the message', () => {
  it.each([
    ['yar roman urdu mein explain karo', 'ur'],
    ['Roman Urdu me samjhao', 'ur'],
    ['explain in urdu please', 'ur'],
    ['please explain in English', 'en'],
    ['english mein batao', 'en'],
    ['make day 2 cheaper', null],
  ])('%s → %s', (msg, lang) => expect(askedLanguage(msg)).toBe(lang));

  it('overrides the toggle for a follow-up', () => {
    const r = validateRequest({ mode: 'chat', chat: { message: 'roman urdu mein explain karo', plan: 'x'.repeat(30), lang: 'en' } });
    expect(r.chat.lang).toBe('ur');
  });

  it('reads the language from the trip notes', () => {
    const r = validateRequest({ mode: 'plan', trip: { destination: 'Hunza', notes: 'Roman Urdu mein likhna', lang: 'en' } });
    expect(r.trip.lang).toBe('ur');
  });
});

describe('switching to a new destination', () => {
  it('keeps the budget, currency and travellers the person mentioned', () => {
    const t = parseNewTrip('<<<NEW_TRIP>>>{"destination":"Dubai, UAE","days":null,"budget":200000,"currency":"pkr","travelers":3}');
    expect(t).toEqual({ destination: 'Dubai, UAE', days: null, budget: 200000, currency: 'PKR', travelers: 3 });
  });
  it('ignores values that do not make sense', () => {
    const t = parseNewTrip('<<<NEW_TRIP>>>{"destination":"Dubai","budget":-5,"currency":"dollars","travelers":99}');
    expect(t).toMatchObject({ budget: null, currency: null, travelers: null });
  });
});
