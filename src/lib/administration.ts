import fs from 'fs';
import path from 'path';
import { cache } from 'react';

export interface CouncilMember {
  name: string;
  party: string;
  role?: string;
  isVerified?: boolean;
}

export interface AdministrationData {
  mayor: string;
  mayorVerified?: boolean;
  /** Abbreviation (e.g. 'PNL') when known from leadership.json. */
  mayorParty?: string;
  viceMayor: string;
  viceMayorVerified?: boolean;
  viceMayorParty?: string;
  councilMembers: CouncilMember[];
}

const DEFAULT_DATA: AdministrationData = {
  mayor: 'BALAN MIHAI',
  mayorVerified: true,
  mayorParty: 'PNL',
  viceMayor: 'Rusu Constantin Lucian',
  viceMayorVerified: true,
  viceMayorParty: 'PNL',
  councilMembers: [
    { name: 'RUSU CONSTANTIN-LUCIAN', party: 'PNL', isVerified: true },
    { name: 'ACATRINEI FLORIN', party: 'PNL', isVerified: true },
    { name: 'LUCA CONSTANTIN-CRISTIAN', party: 'PNL', isVerified: true },
    { name: 'CIOBANU MIRCEA', party: 'PNL', isVerified: true },
    { name: 'LUCA CĂTĂLIN-IONUŢ', party: 'PNL', isVerified: true },
    { name: 'TINCU GEORGEL-DANIEL', party: 'PSD', isVerified: true },
    { name: 'POPA DAN-CONSTANTIN', party: 'PSD', isVerified: true },
    { name: 'LUCA FĂNICĂ', party: 'PSD', isVerified: true },
    { name: 'VORNICU FLORIN', party: 'PSD', isVerified: true },
    { name: 'STRATULAT-PETERCĂ EMMA-CECILIA', party: 'USR', isVerified: true },
    { name: 'DUMITRU RADU', party: 'USR', isVerified: true },
    { name: 'ȘOȘU GEORGETA-IULIANA', party: 'USR', isVerified: true },
    { name: 'COBZARU IONUȚ-CĂTĂLIN', party: 'USR', isVerified: true },
    { name: 'COLOTIN SEBASTIAN', party: 'S.O.S. ROMÂNIA', isVerified: true },
    { name: 'COVALIU LIDIA-CAMELIA', party: 'PARTIDUL VERDE', isVerified: true }
  ],
};

const PARTY_ABBREVIATIONS: Record<string, string> = {
  'PARTIDUL NATIONAL LIBERAL': 'PNL',
  'PARTIDUL SOCIAL DEMOCRAT': 'PSD',
  'UNIUNEA SALVATI ROMANIA': 'USR',
  'PARTIDUL S.O.S. ROMANIA': 'S.O.S. ROMÂNIA',
  'PARTIDUL VERDE': 'PARTIDUL VERDE',
  'ALIANTA PENTRU UNIREA ROMANILOR': 'AUR',
};

const fold = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ȘŞ]/g, 'S').replace(/[ȚŢ]/g, 'T').toUpperCase().trim();

const nameKey = (s: string) => fold(s).replace(/-/g, ' ').replace(/\s+/g, ' ');

/** Short party label: known full names map to abbreviations; short values pass through. */
export function abbreviateParty(party: unknown): string | undefined {
  const v = cleanString(party, 80);
  if (!v) return undefined;
  return PARTY_ABBREVIATIONS[fold(v)] ?? v;
}

function cleanString(v: unknown, max = 200): string | undefined {
  if (typeof v !== 'string') return undefined;
  const t = v.replace(/\s+/g, ' ').trim();
  return t ? t.slice(0, max) : undefined;
}

function asRecord(v: unknown): Record<string, unknown> | undefined {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined;
}

/** Defensive parse: never trusts types in the JSON file; falls back per-field to defaults. */
export function parseAdministrationData(raw: unknown): AdministrationData {
  const root = asRecord(raw);
  if (!root) return DEFAULT_DATA;
  const primar = asRecord(root.primar);
  const vice = asRecord(root.viceprimar);
  const verifiedBec = typeof root.metadata === 'object' && root.metadata !== null
    && typeof asRecord(root.metadata)?.ultima_actualizare_bec === 'string';
  const mayorVerified = typeof primar?.bec_voturi === 'number' && primar.bec_voturi > 0;

  const members: CouncilMember[] = Array.isArray(root.consiliu_local)
    ? root.consiliu_local.flatMap((m): CouncilMember[] => {
        const r = asRecord(m);
        const name = cleanString(r?.nume);
        if (!name) return [];
        return [{ name, party: abbreviateParty(r?.partid) ?? 'N/A', isVerified: verifiedBec }];
      })
    : [];

  const mayor = cleanString(primar?.nume);
  const viceMayor = cleanString(vice?.nume);
  const mayorParty = abbreviateParty(primar?.partid);
  const viceMayorParty = abbreviateParty(vice?.partid)
    ?? (viceMayor ? members.find((m) => nameKey(m.name) === nameKey(viceMayor))?.party : undefined);

  return {
    mayor: mayor ?? DEFAULT_DATA.mayor,
    mayorVerified,
    mayorParty: mayor ? mayorParty : DEFAULT_DATA.mayorParty,
    viceMayor: viceMayor ?? DEFAULT_DATA.viceMayor,
    viceMayorVerified: mayorVerified,
    viceMayorParty: viceMayor ? viceMayorParty : DEFAULT_DATA.viceMayorParty,
    councilMembers: members.length > 0 ? members : DEFAULT_DATA.councilMembers,
  };
}

export const getAdministrationData = cache(async function (): Promise<AdministrationData> {
  try {
    const dataPath = path.join(process.cwd(), 'public/data/leadership.json');
    if (!fs.existsSync(dataPath)) return DEFAULT_DATA;
    return parseAdministrationData(JSON.parse(fs.readFileSync(dataPath, 'utf8')));
  } catch (error) {
    console.error('Error reading administration data:', error);
    return DEFAULT_DATA;
  }
});
