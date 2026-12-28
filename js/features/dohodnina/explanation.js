/** "Kako smo to izračunali?": steps for both parents, rules and legal sources. */
import { h, render } from '../../ui/dom.js';
import { formatEUR } from '../../ui/format.js';
import { dataTable, details, sourceList } from '../../ui/components.js';

export const LINKS = Object.freeze({
  edavki: 'https://edavki.durs.si/',
  law: 'https://pisrs.si/pregledPredpisa?id=ZAKO4697',
  dependants: 'https://fu.gov.si/zivljenjski_dogodki_prebivalci/vzdrzevani_druzinski_clani/',
  assessment: 'https://www.fu.gov.si/davki_in_druge_dajatve/podrocja/dohodnina/letna_odmera_dohodnine/',
  form: 'https://edavki.durs.si/OpenPortal/Dokumenti/doh_vdc.n.sl.pdf',
  testCalculation: 'https://edavki.durs.si/EdavkiPortal/OpenPortal/CommonPages/Documents/New_Doh_Odm.aspx',
  filing: 'https://www.gov.si/novice/2026-12-08-po-novem-vloge-za-olajsavo-za-vzdrzevane-druzinske-clane-le-elektronsko-nic-vec-na-papirju/',
});

function steps({ mother, father }) {
  const row = (label, key, minus) => ({ label: minus ? `− ${label}` : label, mother: mother[key], father: father[key] });
  const either = (key) => mother[key] > 0 || father[key] > 0;
  const money = (v) => formatEUR(v);
  return dataTable({
    caption: 'Koraki za oba starša',
    columns: [{ key: 'label', label: 'Korak' }, { key: 'mother', label: 'Mati', align: 'right', format: money }, { key: 'father', label: 'Oče', align: 'right', format: money }],
    rows: [
      row('Obdavčljivi dohodek', 'gross'), row('prispevki', 'contributions', true), either('costs') && row('stroški', 'costs', true),
      row('splošna olajšava', 'general', true), either('other') && row('druge olajšave', 'other', true), row('olajšava za otroke', 'child', true),
      row('= osnova za dohodnino (najmanj 0)', 'net'), row('Dohodnina po lestvici', 'tax'),
      either('unusedChild') && row('Neizkoriščeni del olajšave za otroke', 'unusedChild'),
    ].filter(Boolean),
  });
}

const sources = () => sourceList({ items: [
      { label: 'Zakon o dohodnini (ZDoh-2)', url: LINKS.law, note: '44. člen: regres in poslovna uspešnost; 111. člen: splošna olajšava; 114. in 115. člen: vzdrževani otroci; 122. člen: lestvica.' },
      { label: 'FURS: vzdrževani družinski člani', url: LINKS.dependants, note: 'Kdo lahko uveljavlja olajšavo in kako si jo starša razdelita.' },
      { label: 'FURS: letna odmera dohodnine', url: LINKS.assessment, note: 'Lestvice, olajšave in roki po letih.' },
      { label: 'Navodilo za vlogo Doh-Vdc', url: LINKS.form },
      { label: 'Oddaja vloge samo prek eDavkov, rok 15. 2. 2027', url: LINKS.filing },
      { label: 'Uradni testni izračun dohodnine', url: LINKS.testCalculation, note: 'Tu lahko naš izračun preverite.' },
    ] });

/** @returns {{node: HTMLElement, update: (result: object|null) => void}} the accordion keeps its open state between updates */
export function howCalculated() {
  const slot = h('div');
  const node = details({ aside: sources() }, slot,
    h('ol', null,
      h('li', null, 'Za vsakega starša od obdavčljivega dohodka odštejemo prispevke, splošno olajšavo, druge olajšave in olajšavo za otroke. Na preostanek uporabimo dohodninsko lestvico.'),
      h('li', null, 'Za drugega, tretjega in vsakega naslednjega otroka je olajšava višja. Vrstni red se določi po datumu rojstva. Uradni testni izračun pri tem šteje samo otroke, ki jih uveljavlja isti starš, in vrstni red določi za celo leto. Tako računamo tudi mi, FURS pa tega ni pisno potrdil.'),
      h('li', null, 'Mesece istega otroka si starša lahko razdelita. Med vsemi razdelitvami po mesecih poiščemo tisto z najnižjo skupno dohodnino.'),
      h('li', null, 'Med rešitvami, ki se razlikujejo za manj kot 1 €, izberemo tisto, ki že velja pri plači. Če je ni, izberemo najpreprostejšo: najprej tako, ki ni odvisna od razlage vrstnega reda, nato tako z najmanj razdeljenimi otroki.')),
    h('p', null, 'Zneske smo primerjali z uradnim testnim izračunom na eDavkih za leto 2026.'));
  return { node, update: (result) => render(slot, result && steps(result)) };
}
