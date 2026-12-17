import { readFileSync } from 'node:fs';

const pasta = new URL('../src/pages/games/TopTrumps/confronto/', import.meta.url);
const tiers = ['free', 'elite', 'evento'];
const elementos = new Set(['fogo', 'terra', 'luz', 'agua', 'ar', 'trevas', 'digital', 'neutro']);
const limiarForte = 70;
const ler = (arquivo) => JSON.parse(readFileSync(arquivo, 'utf8'));
const base = ler(new URL('cartas.json', pasta));
const arquivos = process.argv.slice(2);
const expansoes = (arquivos.length ? arquivos : [new URL('cartas-expansao.json', pasta)]).map(ler);
const chaves = base.atributos;
const origens = new Set();

function medir(carta) {
  const faixas = chaves.map((chave) => carta.atributos?.[chave]);
  const medidas = { carta, faixas, soma: 0, largura: 0, fortes: 0 };
  if (!tiers.includes(carta.tier) || Object.keys(carta.atributos ?? {}).length !== chaves.length) {
    throw new Error('tier ou conjunto de atributos inválido');
  }
  for (const faixa of faixas) {
    const { min, max } = faixa ?? {};
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max > 99 || min > max) {
      throw new Error('faixa inválida (esperados inteiros entre 1 e 99 em ordem crescente)');
    }
    const meio = (min + max) / 2;
    medidas.soma += meio;
    medidas.largura += max - min;
    medidas.fortes += Number(meio >= limiarForte);
  }
  return medidas;
}

const chaveOrcamento = ({ soma, largura, fortes }) => [soma, largura, fortes].join('/');
const atuais = base.cartas.map(medir);
const orcamentos = new Map(tiers.map((tier) => [
  tier, new Set(atuais.filter(({ carta }) => carta.tier === tier).map(chaveOrcamento)),
]));
const novas = [];
let erros = 0;
let proximoId = Math.max(...base.cartas.map(({ id }) => id)) + 1;
for (const expansao of expansoes) {
  if (JSON.stringify(expansao.atributos) !== JSON.stringify(chaves) ||
      !Array.isArray(expansao.cartas) || expansao.cartas.length === 0) {
    throw new Error('expansão sem cartas ou com cabeçalho de atributos incompatível');
  }
  for (const carta of expansao.cartas) {
    const idEsperado = proximoId++;
    try {
      const origemRetcon = /^RETCON cap [1-9]\d*$/.test(carta.origem);
      if (carta.id !== idEsperado || !carta.nome?.trim() ||
          typeof carta.origem !== 'string' || !carta.origem.trim() ||
          (carta.origem.startsWith('RETCON') && !origemRetcon) ||
          (!origemRetcon && origens.has(carta.origem)) ||
          !Array.isArray(carta.elementos) || carta.elementos.length < 1 || carta.elementos.length > 2 ||
          new Set(carta.elementos).size !== carta.elementos.length ||
          !carta.elementos.every((elemento) => elementos.has(elemento))) {
        throw new Error('ID, nome, origem ou elementos inválidos');
      }
      if (!origemRetcon) origens.add(carta.origem);
      const medida = medir(carta);
      novas.push(medida);
      if (!orcamentos.get(carta.tier).has(chaveOrcamento(medida))) {
        throw new Error(`fora do orçamento de ${carta.tier} (soma/largura total/fortes = ${chaveOrcamento(medida)})`);
      }
    } catch (erro) {
      erros++;
      console.error(`REPROVADA #${carta.id} ${carta.nome}: ${erro.message}`);
    }
  }
}

const somar = (valores) => valores.reduce((total, valor) => total + valor, 0);
const intervalo = (valores) => `${Math.min(...valores)}–${Math.max(...valores)}`;
const decimal = (valor) => valor.toFixed(2);
function imprimir(titulo, medidas) {
  console.log(`\n${titulo} (${medidas.length} cartas)`);
  for (const tier of tiers) {
    const grupo = medidas.filter(({ carta }) => carta.tier === tier);
    if (!grupo.length) continue;
    const somas = grupo.map(({ soma }) => soma);
    const larguras = grupo.map(({ largura }) => largura / chaves.length);
    console.log(`${tier} | n=${grupo.length} | Σ médios=${somar(somas)} | soma/carta=${decimal(somar(somas)/grupo.length)} [${intervalo(somas)}] | ponto médio/atributo=${decimal(somar(somas)/(grupo.length * chaves.length))} | largura média=${decimal(somar(larguras)/grupo.length)}`);
    console.log('  Limites por atributo: ' + chaves.map((chave, i) =>
      `${chave}=${Math.min(...grupo.map(({ faixas }) => faixas[i].min))}–${Math.max(...grupo.map(({ faixas }) => faixas[i].max))}`
    ).join(' · '));
    console.log('  Fortes por ID: ' + grupo.map(({ carta, fortes }) => `${carta.id}=${fortes}`).join(' '));
  }
}

console.log(`Atributo forte: ponto médio ≥ ${limiarForte}. Largura: max − min.`);
imprimir('Base', atuais);
imprimir('Expansão', novas);
imprimir('Base + expansão', [...atuais, ...novas]);
console.log(erros ? `\nREPROVADO: ${erros} carta(s).` : `\nAPROVADO: ${novas.length} cartas dentro do orçamento do tier.`);
process.exitCode = Number(erros > 0);
