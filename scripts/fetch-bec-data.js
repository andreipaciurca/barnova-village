const fs = require('fs');
const path = require('path');
const { safeGet } = require('./lib/http');
const { stable, cleanText } = require('./lib/leadership-parse');
const BEC_FALLBACK = require('./bec-reference-data');

/**
 * Syncs BEC (AEP) election results into public/data/leadership.json.
 * Falls back to validated reference data if the live API is unavailable.
 * `metadata.ultima_actualizare_bec` only changes when the data itself changes.
 */
const BEC_HOSTS = ['prezenta.roaep.ro'];
const COUNTY_CODE = '24'; // Iași
const ELECTION_TYPE = 'locale';
const LEADERSHIP_PATH = path.join(__dirname, '../public/data/leadership.json');

function latestElectionDate() {
  return new Date().getFullYear() >= 2028 ? '2028' : '09062024';
}

async function fetchBecData(kind, date) {
  const url = `https://prezenta.roaep.ro/${ELECTION_TYPE}${date}/data/json/sicm/results/result-local-${kind === 'p' ? 'mayor' : 'council'}-${COUNTY_CODE}.json`;
  try {
    const res = await safeGet(url, BEC_HOSTS, {
      headers: { Accept: 'application/json', 'User-Agent': 'barnova-village-sync/1.0' },
    });
    return Array.isArray(res.data) ? res.data : null; // HTML 404 pages arrive as strings
  } catch (e) {
    console.warn(`BEC fetch failed (${kind}): ${e.message}`);
    return null;
  }
}

/** Returns validated { winner, votes, percentage } for Bârnova or null. */
function extractMayor(data) {
  if (!Array.isArray(data)) return null;
  const row = data.find((i) => i && typeof i.uat_name === 'string' && /b[iî]rnova|barnova/i.test(i.uat_name));
  if (!row || !Array.isArray(row.candidates)) return null;
  const cands = row.candidates
    .filter((c) => c && typeof c.candidate_name === 'string' && Number.isFinite(Number(c.votes)))
    .map((c) => ({ name: cleanText(c.candidate_name, 100), votes: Number(c.votes), pct: Number(c.votes_percentage) }))
    .sort((a, b) => b.votes - a.votes);
  if (!cands.length || !cands[0].name || cands[0].votes <= 0) return null;
  return { winner: cands[0].name, votes: cands[0].votes, percentage: Number.isFinite(cands[0].pct) ? cands[0].pct : null };
}

async function main() {
  const date = latestElectionDate();
  console.log(`Fetching/validating BEC data for Bârnova (${ELECTION_TYPE}${date})`);
  const finalData = JSON.parse(JSON.stringify(BEC_FALLBACK));

  const [mayorRaw, councilRaw] = [await fetchBecData('p', date), await fetchBecData('cl', date)];
  if (mayorRaw && councilRaw) {
    const live = extractMayor(mayorRaw);
    if (live && live.percentage !== null) {
      if (live.winner.toLowerCase() !== finalData.primar.winner.toLowerCase()) {
        // Party is not guaranteed in the live payload; do not pair a new winner with the old party.
        throw new Error(`Live winner "${live.winner}" differs from reference "${finalData.primar.winner}"; update scripts/bec-reference-data.js manually.`);
      }
      finalData.primar.votes = live.votes;
      finalData.primar.percentage = live.percentage;
      console.log('Applied live AEP mayor results.');
    } else {
      console.log('Live payload had no usable Bârnova mayor row; using reference data.');
    }
  } else {
    console.log('Live API unavailable; using validated reference data.');
  }

  if (!finalData.primar.winner || !Array.isArray(finalData.consiliu_local.members) || finalData.consiliu_local.members.length < 5) {
    throw new Error('Reference BEC data malformed');
  }

  let leadership;
  try {
    leadership = JSON.parse(fs.readFileSync(LEADERSHIP_PATH, 'utf8'));
  } catch (e) {
    throw new Error(`Cannot read existing leadership.json (${e.message}); refusing to create from BEC data alone`);
  }
  const before = stable(leadership);

  const next = { ...leadership };
  next.primar = {
    ...(leadership.primar || {}),
    nume: finalData.primar.winner,
    partid: finalData.primar.party,
    bec_voturi: finalData.primar.votes,
    bec_procent: finalData.primar.percentage + '%',
  };
  next.consiliu_local = finalData.consiliu_local.members.map((m) => ({ nume: m.name, partid: m.party }));
  next.bec_rezultate_partide = finalData.consiliu_local.parties.map((p) => ({
    partid: p.party, voturi: p.votes, procent: p.percentage + '%', mandate: p.mandates,
  }));
  const sursa = `${ELECTION_TYPE}${date}`;
  const prevMeta = leadership.metadata || {};
  next.metadata = { ultima_actualizare_bec: prevMeta.ultima_actualizare_bec, sursa_bec_id: sursa };

  if (stable({ ...next, metadata: prevMeta }) === before && prevMeta.sursa_bec_id === sursa) {
    console.log('BEC data unchanged; leadership.json untouched.');
    return;
  }
  next.metadata.ultima_actualizare_bec = new Date().toISOString();
  fs.writeFileSync(`${LEADERSHIP_PATH}.tmp`, stable(next) + '\n');
  fs.renameSync(`${LEADERSHIP_PATH}.tmp`, LEADERSHIP_PATH);
  console.log('leadership.json updated with BEC data.');
}

main().catch((e) => { console.error('fetch-bec-data FAILED:', e.message); process.exit(1); });
