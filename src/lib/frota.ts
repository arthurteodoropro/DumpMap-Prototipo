import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { cacambas, localizacaoCacamba, type Cacamba, type PontoMapa, type Status } from './data';
import { empresaPrincipal } from './empresas';
import type { Movimentacao } from './movimentacoes';

const bancos = new Map<string, DatabaseSync>();

export function getDatabase(empresa: string) {
  if (typeof empresa !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(empresa)) {
    throw new Error('Empresa inválida.');
  }
  const principal = resolve(process.env.DUMPMAP_DB_PATH || '.dumpmap/frota.sqlite');
  const path = empresa === empresaPrincipal ? principal : join(principal + '.empresas', empresa + '.sqlite');
  const existente = bancos.get(path);
  if (existente) return existente;

  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);

  try {
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; BEGIN IMMEDIATE;');
    db.exec(`
      CREATE TABLE IF NOT EXISTS cacambas (
        id TEXT PRIMARY KEY NOT NULL,
        volume REAL NOT NULL CHECK (volume > 0),
        status TEXT NOT NULL CHECK (status IN ('Disponível', 'Locada', 'Em transporte', 'Manutenção')),
        cliente TEXT NOT NULL DEFAULT '',
        endereco TEXT NOT NULL,
        bairro TEXT NOT NULL DEFAULT '',
        retirada TEXT NOT NULL DEFAULT '—',
        lat REAL,
        lng REAL
      );
      CREATE TABLE IF NOT EXISTS locacoes (
        id INTEGER PRIMARY KEY,
        cacamba_id TEXT NOT NULL REFERENCES cacambas(id),
        cliente TEXT NOT NULL,
        endereco_entrega TEXT NOT NULL,
        retirada_prevista TEXT NOT NULL,
        encerrada_em TEXT
      );
      CREATE UNIQUE INDEX IF NOT EXISTS locacoes_ativa_por_cacamba
        ON locacoes(cacamba_id) WHERE encerrada_em IS NULL;
      CREATE TABLE IF NOT EXISTS movimentacoes (
        locacao_id INTEGER NOT NULL REFERENCES locacoes(id),
        etapa INTEGER NOT NULL CHECK (etapa BETWEEN 1 AND 4),
        operador TEXT NOT NULL,
        registrada_em TEXT NOT NULL,
        PRIMARY KEY (locacao_id, etapa)
      );
      CREATE TABLE IF NOT EXISTS funcionarios (
        email TEXT PRIMARY KEY NOT NULL, nome TEXT NOT NULL, senha TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessoes (
        token_hash TEXT PRIMARY KEY NOT NULL, email TEXT NOT NULL, origem TEXT NOT NULL,
        credencial TEXT NOT NULL, expira_em INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS cacambas_arquivadas (
        id TEXT PRIMARY KEY NOT NULL REFERENCES cacambas(id)
      );
    `);
    if (!db.prepare('PRAGMA table_info(cacambas)').all().some(coluna => coluna.name === 'status_em')) {
      db.exec(`
        ALTER TABLE cacambas ADD COLUMN status_em TEXT;
        UPDATE cacambas SET status_em = (
          SELECT MAX(m.registrada_em)
          FROM movimentacoes m JOIN locacoes l ON l.id = m.locacao_id
          WHERE l.cacamba_id = cacambas.id
        );
      `);
    }

    const schemaCampo = `
      CREATE TABLE IF NOT EXISTS registros_campo (
        id INTEGER PRIMARY KEY,
        cacamba_id TEXT NOT NULL REFERENCES cacambas(id),
        operador TEXT NOT NULL,
        ocorreu_em TEXT NOT NULL,
        local TEXT NOT NULL,
        carga TEXT CHECK (carga IN ('Carregado', 'Descarregado')),
        status TEXT CHECK (status IN ('Disponível', 'Locada', 'Em transporte', 'Manutenção')),
        lat REAL,
        lng REAL,
        CHECK ((carga IS NULL) != (status IS NULL))
      );
    `;
    const legado = db.prepare('PRAGMA table_info(registros_campo)').all()
      .some(coluna => coluna.name === 'carga' && coluna.notnull === 1);
    if (legado) db.exec('ALTER TABLE registros_campo RENAME TO registros_campo_legado');
    db.exec(schemaCampo);
    if (legado) {
      db.exec(`
        INSERT INTO registros_campo (id, cacamba_id, operador, ocorreu_em, local, carga, lat, lng)
        SELECT id, cacamba_id, operador, ocorreu_em, local, carga, lat, lng FROM registros_campo_legado;
        DROP TABLE registros_campo_legado;
      `);
    }
    db.exec(`
      CREATE TABLE IF NOT EXISTS deslocamentos (
        id INTEGER PRIMARY KEY,
        cacamba_id TEXT NOT NULL REFERENCES cacambas(id),
        origem TEXT NOT NULL,
        destino TEXT NOT NULL,
        destino_sede INTEGER NOT NULL CHECK (destino_sede IN (0, 1)),
        saida_id INTEGER NOT NULL UNIQUE REFERENCES registros_campo(id),
        chegada_id INTEGER UNIQUE REFERENCES registros_campo(id)
      );
      CREATE UNIQUE INDEX IF NOT EXISTS deslocamento_ativo_por_cacamba
        ON deslocamentos(cacamba_id) WHERE chegada_id IS NULL;
      CREATE INDEX IF NOT EXISTS registros_campo_recentes
        ON registros_campo(cacamba_id, ocorreu_em DESC, id DESC);
    `);
    const colunasDeslocamento = db.prepare('PRAGMA table_info(deslocamentos)').all();
    if (!colunasDeslocamento.some(coluna => coluna.name === 'destino_lat')) {
      db.exec('ALTER TABLE deslocamentos ADD COLUMN destino_lat REAL');
    }
    if (!colunasDeslocamento.some(coluna => coluna.name === 'destino_lng')) {
      db.exec('ALTER TABLE deslocamentos ADD COLUMN destino_lng REAL');
    }
    for (const tabela of ['registros_campo', 'movimentacoes']) {
      if (!db.prepare(`PRAGMA table_info(${tabela})`).all().some(coluna => coluna.name === 'operador_nome')) {
        db.exec(`
          ALTER TABLE ${tabela} ADD COLUMN operador_nome TEXT;
          UPDATE ${tabela} SET operador_nome = (
            SELECT nome FROM funcionarios WHERE email = ${tabela}.operador
          );
        `);
      }
    }
    if (empresa === empresaPrincipal) {
      if (!db.prepare('PRAGMA table_info(funcionarios)').all().some(coluna => coluna.name === 'empresa_id')) {
        db.exec("ALTER TABLE funcionarios ADD COLUMN empresa_id TEXT NOT NULL DEFAULT 'principal'");
      }
      if (!db.prepare('PRAGMA table_info(sessoes)').all().some(coluna => coluna.name === 'empresa_id')) {
        db.exec("ALTER TABLE sessoes ADD COLUMN empresa_id TEXT NOT NULL DEFAULT 'principal'");
      }
      db.exec('CREATE TABLE IF NOT EXISTS inicializacao_frota (id INTEGER PRIMARY KEY)');
      if (db.prepare('INSERT INTO inicializacao_frota VALUES (1) ON CONFLICT DO NOTHING').run().changes) {
        const seed = db.prepare(`
          INSERT INTO cacambas (id, volume, status, cliente, endereco, bairro, lat, lng)
          VALUES (?, 1, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING
        `);
        for (const c of cacambas) {
          seed.run(c.id, c.status, c.cliente, c.endereco, c.bairro, c.lat, c.lng);
        }
      }
    }
    db.exec('COMMIT');
  } catch (error) {
    db.close();
    throw error;
  }

  bancos.set(path, db);
  return db;
}

const consultaFrota = `
  SELECT c.id, c.status, r.ocorreu_em AS atualizadaEm,
    COALESCE(pos.local, CASE m.etapa
      WHEN 1 THEN c.endereco
      WHEN 2 THEN l.endereco_entrega
      WHEN 3 THEN l.endereco_entrega
      ELSE c.endereco
    END) AS endereco,
    CASE WHEN m.etapa IS NULL AND pos.id IS NULL THEN c.bairro ELSE '' END AS bairro,
    CASE WHEN pos.id IS NOT NULL THEN pos.lat WHEN m.etapa IS NULL THEN c.lat END AS lat,
    CASE WHEN pos.id IS NOT NULL THEN pos.lng WHEN m.etapa IS NULL THEN c.lng END AS lng,
    COALESCE(l.cliente, c.cliente) AS cliente,
    l.endereco_entrega AS enderecoEntrega
  FROM cacambas c
  LEFT JOIN locacoes l ON l.cacamba_id = c.id AND l.encerrada_em IS NULL
  LEFT JOIN movimentacoes m ON m.locacao_id = l.id AND m.etapa = (
    SELECT MAX(etapa) FROM movimentacoes WHERE locacao_id = l.id
  )
  LEFT JOIN registros_campo r ON r.id = (
    SELECT id FROM registros_campo WHERE cacamba_id = c.id ORDER BY ocorreu_em DESC, id DESC LIMIT 1
  )
  LEFT JOIN registros_campo pos ON pos.id = r.id AND NOT EXISTS (
    SELECT 1 FROM movimentacoes mov JOIN locacoes loc ON loc.id = mov.locacao_id
    WHERE loc.cacamba_id = c.id AND mov.registrada_em >= r.ocorreu_em
      AND substr(mov.registrada_em, 1, 16) > substr(r.ocorreu_em, 1, 16)
  )
  WHERE NOT EXISTS (SELECT 1 FROM cacambas_arquivadas a WHERE a.id = c.id)
`;

export function listarCacambas(empresa: string) {
  const rows = getDatabase(empresa).prepare(consultaFrota + ' ORDER BY c.id').all();
  return rows.map(row => ({ ...row }) as Cacamba);
}

export function buscarCacamba(empresa: string, id: string) {
  const registro = getDatabase(empresa).prepare(consultaFrota + ' AND c.id = ?').get(id);
  return registro ? { ...registro } as Cacamba : undefined;
}

export function buscarCacambaPeloNumero(empresa: string, numero: string) {
  if (!/^\d{1,32}$/.test(numero)) return { ambigua: false };

  const numeroSemZeros = numero.replace(/^0+(?=\d)/, '');
  const correspondencias = listarCacambas(empresa).filter(({ id }) => {
    const digitos = id.match(/\d+$/)?.[0];
    return digitos?.replace(/^0+(?=\d)/, '') === numeroSemZeros;
  });

  return {
    cacamba: correspondencias.length === 1 ? correspondencias[0] : undefined,
    ambigua: correspondencias.length > 1,
  };
}

// O SQLite legado exige volume positivo. O campo não faz parte do cadastro.
export function cadastrarCacamba(empresa: string, c: Pick<Cacamba, 'id' | 'status' | 'endereco' | 'bairro' | 'lat' | 'lng'>) {
  const result = getDatabase(empresa).prepare(`
    INSERT INTO cacambas (id, volume, status, endereco, bairro, lat, lng)
    VALUES (?, 1, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING
  `).run(c.id, c.status, c.endereco, c.bairro, c.lat, c.lng);

  return result.changes > 0;
}


type NovaLocacao = {
  cacambaId: string;
  cliente: string;
  enderecoEntrega: string;
};

export function listarCacambasDisponiveis(empresa: string) {
  return getDatabase(empresa).prepare(`
    SELECT id FROM cacambas WHERE status = 'Disponível'
      AND id NOT IN (SELECT id FROM cacambas_arquivadas)
      AND id NOT IN (SELECT cacamba_id FROM locacoes WHERE encerrada_em IS NULL)
      AND id NOT IN (SELECT cacamba_id FROM deslocamentos WHERE chegada_id IS NULL)
    ORDER BY id
  `).all().map(row => ({ ...row }) as Pick<Cacamba, 'id'>);
}

export function criarLocacao(empresa: string, locacao: NovaLocacao) {
  const db = getDatabase(empresa);
  db.exec('BEGIN IMMEDIATE');

  try {
    const reserva = db.prepare(`
      UPDATE cacambas SET status = 'Locada', status_em = ?
      WHERE id = ? AND status = 'Disponível'
        AND id NOT IN (SELECT id FROM cacambas_arquivadas)
        AND id NOT IN (SELECT cacamba_id FROM deslocamentos WHERE chegada_id IS NULL)
        AND NOT EXISTS (
          SELECT 1 FROM locacoes WHERE cacamba_id = ? AND encerrada_em IS NULL
        )
    `).run(new Date().toISOString(), locacao.cacambaId, locacao.cacambaId);

    if (!reserva.changes) {
      db.exec('ROLLBACK');
      return false;
    }

    // A coluna legada é obrigatória no SQLite. Um valor vazio representa ausência de agendamento.
    db.prepare(`
      INSERT INTO locacoes (cacamba_id, cliente, endereco_entrega, retirada_prevista)
      VALUES (?, ?, ?, '')
    `).run(locacao.cacambaId, locacao.cliente, locacao.enderecoEntrega);

    db.exec('COMMIT');
    return true;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}


export function temLocacaoAtiva(empresa: string, cacambaId: string) {
  return !!getDatabase(empresa).prepare(
    'SELECT 1 FROM locacoes WHERE cacamba_id = ? AND encerrada_em IS NULL',
  ).get(cacambaId);
}

export function listarMovimentacoes(empresa: string, cacambaId?: string) {
  return getDatabase(empresa).prepare(`
    SELECT l.cacamba_id AS codigo, m.locacao_id AS locacaoId, m.etapa, COALESCE(m.operador_nome, m.operador) AS responsavel, m.registrada_em AS registradaEm
    FROM movimentacoes m JOIN locacoes l ON l.id = m.locacao_id
    WHERE (? IS NULL OR l.cacamba_id = ?)
    ORDER BY m.registrada_em DESC, l.id DESC, m.etapa DESC
    LIMIT ?
  `).all(cacambaId ?? null, cacambaId ?? null, cacambaId ? -1 : 5) as unknown as (Movimentacao & { codigo: string })[];
}

export function alterarCodigoCacamba(empresa: string, codigo: string, novoCodigo: string) {
  const db = getDatabase(empresa);
  db.exec('BEGIN IMMEDIATE');
  try {
    if (!buscarCacamba(empresa, codigo)) {
      db.exec('ROLLBACK');
      return 'inexistente';
    }
    if (codigo === novoCodigo) {
      db.exec('COMMIT');
      return 'alterado';
    }
    if (db.prepare('SELECT 1 FROM cacambas WHERE id = ?').get(novoCodigo)) {
      db.exec('ROLLBACK');
      return 'duplicado';
    }

    db.exec('PRAGMA defer_foreign_keys = ON');
    db.prepare('UPDATE cacambas SET id = ? WHERE id = ?').run(novoCodigo, codigo);
    for (const tabela of ['locacoes', 'registros_campo', 'deslocamentos']) {
      db.prepare(`UPDATE ${tabela} SET cacamba_id = ? WHERE cacamba_id = ?`).run(novoCodigo, codigo);
    }
    db.exec('COMMIT');
    return 'alterado';
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function arquivarCacamba(empresa: string, codigo: string) {
  return !!getDatabase(empresa).prepare(`
    INSERT INTO cacambas_arquivadas
    SELECT id FROM cacambas WHERE id = ? AND NOT EXISTS (
      SELECT 1 FROM locacoes WHERE cacamba_id = ? AND encerrada_em IS NULL
    ) AND id NOT IN (SELECT cacamba_id FROM deslocamentos WHERE chegada_id IS NULL)
    ON CONFLICT DO NOTHING
  `).run(codigo, codigo).changes;
}

type Operador = { email: string; nome?: string };

type RegistroCampo = {
  codigo: string; horario: string; local: string;
  lat: number | null; lng: number | null;
};

function inserirRegistroCampo(db: DatabaseSync, r: RegistroCampo & { operador: Operador; status: Status }) {
  return db.prepare(`
    INSERT INTO registros_campo (cacamba_id, operador, operador_nome, ocorreu_em, local, status, lat, lng)
    SELECT id, ?, ?, ?, ?, ?, ?, ? FROM cacambas
    WHERE id = ? AND id NOT IN (SELECT id FROM cacambas_arquivadas)
  `).run(r.operador.email, r.operador.nome ?? null, r.horario, r.local, r.status, r.lat, r.lng, r.codigo);
}

export function registrarEmCampo(empresa: string, r: RegistroCampo & { operador: Operador; status: Status }) {
  const db = getDatabase(empresa);
  db.exec('BEGIN IMMEDIATE');
  try {
    if (buscarDeslocamentoAtivo(empresa, r.codigo)) {
      db.exec('ROLLBACK');
      return false;
    }
    const registro = inserirRegistroCampo(db, r);
    if (registro.changes) {
      db.prepare(`
        UPDATE cacambas SET status = ?, status_em = ?
        WHERE id = ? AND (status_em IS NULL OR substr(status_em, 1, 16) <= substr(?, 1, 16))
      `).run(r.status, r.horario, r.codigo, r.horario);
    }
    db.exec('COMMIT');
    return registro.changes > 0;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

type Deslocamento = { id: number; origem: string; destino: string; sede: boolean; destinoLat: number | null; destinoLng: number | null };

export function buscarDeslocamentoAtivo(empresa: string, codigo: string): Deslocamento | undefined {
  const row = getDatabase(empresa).prepare(`
    SELECT id, origem, destino, destino_sede AS sede, destino_lat AS destinoLat, destino_lng AS destinoLng
    FROM deslocamentos
    WHERE cacamba_id = ? AND chegada_id IS NULL
  `).get(codigo) as (Omit<Deslocamento, 'sede'> & { sede: number }) | undefined;
  return row && { ...row, sede: Boolean(row.sede) };
}

export function registrarSaida(
  empresa: string, codigo: string, operador: Operador, origem: string, destino: string, sede: boolean,
  ponto?: PontoMapa,
) {
  const db = getDatabase(empresa);
  db.exec('BEGIN IMMEDIATE');
  try {
    const atual = buscarCacamba(empresa, codigo);
    if (!atual || localizacaoCacamba(atual) !== origem || buscarDeslocamentoAtivo(empresa, codigo)) {
      db.exec('ROLLBACK');
      return false;
    }

    const horario = new Date().toISOString();
    const saida = inserirRegistroCampo(db, {
      codigo, operador, horario, local: origem, status: 'Em transporte', lat: atual.lat, lng: atual.lng,
    });
    db.prepare(`
      INSERT INTO deslocamentos (cacamba_id, origem, destino, destino_sede, saida_id, destino_lat, destino_lng)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(codigo, origem, destino, Number(sede), saida.lastInsertRowid, ponto?.[0] ?? null, ponto?.[1] ?? null);
    db.prepare("UPDATE cacambas SET status = 'Em transporte', status_em = ? WHERE id = ?").run(horario, codigo);
    db.exec('COMMIT');
    return true;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function registrarChegada(
  empresa: string, codigo: string, id: number, operador: Operador, statusDestino: Exclude<Status, 'Em transporte'>,
  lat: number | null, lng: number | null,
) {
  const db = getDatabase(empresa);
  db.exec('BEGIN IMMEDIATE');
  try {
    const deslocamento = buscarDeslocamentoAtivo(empresa, codigo);
    if (!deslocamento || deslocamento.id !== id) {
      db.exec('ROLLBACK');
      return false;
    }

    const horario = new Date().toISOString();
    const status = deslocamento.sede ? 'Disponível' : statusDestino;
    const chegada = inserirRegistroCampo(db, { codigo, operador, horario, local: deslocamento.destino, status,
      lat: lat ?? deslocamento.destinoLat, lng: lng ?? deslocamento.destinoLng,
    });
    db.prepare('UPDATE deslocamentos SET chegada_id = ? WHERE id = ?').run(chegada.lastInsertRowid, id);
    if (deslocamento.sede) {
      db.prepare('UPDATE locacoes SET encerrada_em = ? WHERE cacamba_id = ? AND encerrada_em IS NULL').run(horario, codigo);
      db.prepare("UPDATE cacambas SET cliente = '' WHERE id = ?").run(codigo);
    }
    db.prepare('UPDATE cacambas SET status = ?, status_em = ? WHERE id = ?').run(status, horario, codigo);
    db.exec('COMMIT');
    return true;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function listarRegistrosCampo(empresa: string, codigo?: string) {
  return getDatabase(empresa).prepare(`
    SELECT r.id, r.cacamba_id AS codigo, COALESCE(r.operador_nome, r.operador) AS responsavel, r.ocorreu_em AS horario, r.local, r.status, r.carga, r.lat, r.lng,
      COALESCE(saida.origem, chegada.origem) AS origem,
      COALESCE(saida.destino, chegada.destino) AS destino,
      CASE WHEN saida.id IS NOT NULL THEN 'Saída' WHEN chegada.id IS NOT NULL THEN 'Chegada' END AS evento
    FROM registros_campo r
    LEFT JOIN deslocamentos saida ON saida.saida_id = r.id
    LEFT JOIN deslocamentos chegada ON chegada.chegada_id = r.id
    WHERE (? IS NULL OR r.cacamba_id = ?)
    ORDER BY r.ocorreu_em DESC, r.id DESC LIMIT 20
  `).all(codigo ?? null, codigo ?? null) as (RegistroCampo & {
    id: number; responsavel: string; status: Status | null; carga: 'Carregado' | 'Descarregado' | null;
    evento: 'Saída' | 'Chegada' | null; origem: string | null; destino: string | null;
  })[];
}
