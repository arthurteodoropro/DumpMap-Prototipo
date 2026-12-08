import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { cacambas, type Cacamba } from './data';

let database: DatabaseSync | undefined;

function getDatabase() {
  if (database) return database;

  const path = resolve(process.env.DUMPMAP_DB_PATH || '.dumpmap/frota.sqlite');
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
        lng REAL,
        contrato TEXT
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
    `);
    const seed = db.prepare(`
      INSERT INTO cacambas (id, volume, status, cliente, endereco, bairro, retirada, lat, lng, contrato)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING
    `);
    for (const c of cacambas) {
      seed.run(c.id, c.volume, c.status, c.cliente, c.endereco, c.bairro, c.retirada, c.lat, c.lng, c.contrato ?? null);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.close();
    throw error;
  }

  database = db;
  return db;
}

const consultaFrota = `
  SELECT c.id, c.volume, c.status, c.endereco, c.bairro, c.lat, c.lng,
    COALESCE(l.cliente, c.cliente) AS cliente,
    COALESCE(strftime('%d/%m/%Y', l.retirada_prevista), c.retirada) AS retirada,
    CASE WHEN l.id IS NULL THEN c.contrato ELSE printf('LOC-%04d', l.id) END AS contrato,
    l.endereco_entrega AS enderecoEntrega
  FROM cacambas c
  LEFT JOIN locacoes l ON l.cacamba_id = c.id AND l.encerrada_em IS NULL
`;

export function listarCacambas() {
  const rows = getDatabase().prepare(consultaFrota + ' ORDER BY c.id').all();
  return rows.map(row => ({ ...row }) as Cacamba);
}

export function buscarCacamba(id: string) {
  return getDatabase().prepare(consultaFrota + ' WHERE c.id = ?').get(id) as Cacamba | undefined;
}

export function cadastrarCacamba(c: Pick<Cacamba, 'id' | 'volume' | 'status' | 'endereco' | 'bairro' | 'lat' | 'lng'>) {
  const result = getDatabase().prepare(`
    INSERT INTO cacambas (id, volume, status, endereco, bairro, lat, lng)
    VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING
  `).run(c.id, c.volume, c.status, c.endereco, c.bairro, c.lat, c.lng);

  return result.changes > 0;
}


type NovaLocacao = {
  cacambaId: string;
  cliente: string;
  enderecoEntrega: string;
  retiradaPrevista: string;
};

export function listarCacambasDisponiveis() {
  return getDatabase().prepare(`
    SELECT id, volume FROM cacambas WHERE status = 'Disponível' ORDER BY id
  `).all().map(row => ({ ...row }) as Pick<Cacamba, 'id' | 'volume'>);
}

export function listarRetiradas() {
  return getDatabase().prepare(`
    SELECT cacamba_id AS cacambaId, cliente, endereco_entrega AS enderecoEntrega,
      retirada_prevista AS retiradaPrevista,
      strftime('%d/%m/%Y', retirada_prevista) AS dataFormatada
    FROM locacoes
    WHERE encerrada_em IS NULL
    ORDER BY retirada_prevista, cacamba_id
  `).all() as unknown as (NovaLocacao & { dataFormatada: string })[];
}

export function criarLocacao(locacao: NovaLocacao) {
  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');

  try {
    const reserva = db.prepare(`
      UPDATE cacambas SET status = 'Locada'
      WHERE id = ? AND status = 'Disponível'
        AND NOT EXISTS (
          SELECT 1 FROM locacoes WHERE cacamba_id = ? AND encerrada_em IS NULL
        )
    `).run(locacao.cacambaId, locacao.cacambaId);

    if (!reserva.changes) {
      db.exec('ROLLBACK');
      return false;
    }

    db.prepare(`
      INSERT INTO locacoes (cacamba_id, cliente, endereco_entrega, retirada_prevista)
      VALUES (?, ?, ?, ?)
    `).run(locacao.cacambaId, locacao.cliente, locacao.enderecoEntrega, locacao.retiradaPrevista);

    db.exec('COMMIT');
    return true;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
