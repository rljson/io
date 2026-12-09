// @license
// Copyright (c) 2025 Rljson
//
// Use of this source code is governed by terms that can be
// found in the LICENSE file in the root of this package.

import { hip } from '@rljson/hash';
import { jsonValueType } from '@rljson/json';
import { exampleTableCfg, Rljson } from '@rljson/rljson';

import { beforeEach, describe, expect, it } from 'vitest';

import { Io } from '../src/io';
import { IoTools } from '../src/io-tools';

describe('IoTools', () => {
  let ioTools: IoTools;
  let io: Io;
  beforeEach(async () => {
    ioTools = await IoTools.example();
    io = ioTools.io;
  });

  describe('throwWhenTableDoesNotExist', () => {
    it('should throw an error if the table does not exist', async () => {
      const tableKey = 'nonExistentTable';
      await expect(
        ioTools.throwWhenTableDoesNotExist(tableKey),
      ).rejects.toThrow(`Table "${tableKey}" not found`);
    });
    it('should not throw an error if the table exists', async () => {
      const tableKey = 'existingTable';
      await io.createOrExtendTable({
        tableCfg: exampleTableCfg({ key: tableKey }),
      });
      await expect(
        ioTools.throwWhenTableDoesNotExist(tableKey),
      ).resolves.not.toThrow();
    });
  });

  describe('throwWhenTablesDoNotExist', () => {
    it('should throw an error if any table does not exist', async () => {
      const rljson: Rljson = {
        unknownTable: { _data: [] } as any,
      };

      let message: string | undefined;
      try {
        await ioTools.throwWhenTablesDoNotExist(rljson);
      } catch (e) {
        message = (e as Error).message;
      }
      expect(message).toBe('The following tables do not exist: unknownTable');
    });

    it('should not throw an error if all tables exist', async () => {
      await io.createOrExtendTable({
        tableCfg: exampleTableCfg({ key: 'existingTable1' }),
      });
      await io.createOrExtendTable({
        tableCfg: exampleTableCfg({ key: 'existingTable2' }),
      });
      await expect(
        ioTools.throwWhenTablesDoNotExist({
          existingTable1: {},
          existingTable2: {},
        } as any),
      ).resolves.not.toThrow();
    });
  });

  describe('throwWhenTableDataDoesNotMatchCfg', () => {
    it('throws when data contains a column not in the cfg', async () => {
      const tableCfg = exampleTableCfg();
      await io.createOrExtendTable({ tableCfg });

      const data: Rljson = {
        table: {
          _type: 'components',
          _data: [
            { a: 1, b: 2, c: 3 }, // Extra column 'c'
            { a: '1', b: 2 }, // Fine
          ],
        },
      };

      const errors: string[] = [];
      try {
        await ioTools.throwWhenTableDataDoesNotMatchCfg(data);
      } catch (e) {
        const errs = (e as Error).message.split('\n');
        errors.push(...errs);
      }

      expect(errors).toEqual([
        'Table data does not match the configuration.',
        '',
        'Errors:',
        '- Column "a" in row 0 of "table" has type "number", but expected "string"',
        '- Column "c" in row 0 of table "table" does not exist.',
      ]);
    });

    it('ignores tables of type tableCfgs', async () => {
      const data: Rljson = {
        tableCfgs: {
          _type: 'tableCfgs',
          _data: [{ anything: 'goes', _hash: '' }],
        },
      } as unknown as Rljson;

      await expect(
        ioTools.throwWhenTableDataDoesNotMatchCfg(data),
      ).resolves.toBeUndefined();
    });
  });

  describe('allTableKeys', () => {
    it('should return a list of all table names', async () => {
      await io.createOrExtendTable({ tableCfg: exampleTableCfg() });

      await expect(ioTools.allTableKeys()).resolves.toEqual([
        'revisions',
        'table',
        'tableCfgs',
      ]);
    });

    it('should return an empty array if no tables are created', async () => {
      const tables = await ioTools.allTableKeys();
      expect(tables).toEqual(['revisions', 'tableCfgs']);
    });
  });

  describe('initRevisionsTable()', () => {
    it('gives the revisions table an optional version column', async () => {
      const cfg = await ioTools.tableCfg('revisions');
      const version = cfg.columns.find((column) => column.key === 'version');
      expect(version?.type).toBe('number');
    });

    it('accepts revisions with and without a version', async () => {
      const revision = {
        table: 'catalogs',
        predecessor: 'p',
        successor: 's',
        timestamp: 1,
        id: 'velora',
      };
      await ioTools.io.write({
        data: {
          revisions: {
            _type: 'revisions',
            _data: [revision, { ...revision, version: 2 }],
          },
        } as any,
      });
      expect(await ioTools.io.rowCount('revisions')).toBe(2);
    });
  });

  describe('tableCfg(table)', () => {
    it('should return the configuration of a given table', async () => {
      const tableCfg = hip(exampleTableCfg());
      await io.createOrExtendTable({ tableCfg });
      await expect(ioTools.tableCfg(tableCfg.key)).resolves.toEqual(tableCfg);
    });

    it('should throw an error if the table is not found', async () => {
      await expect(ioTools.tableCfg('unknown')).rejects.toThrow(
        'Table "unknown" not found',
      );
    });
  });

  describe('tableCfgsTableCfg', () => {
    it('contains a column config for each key', () => {
      const cfg = IoTools.tableCfgsTableCfg;
      const keys = Object.keys(cfg);
      const columns = cfg.columns;
      expect(keys.length).toBe(columns.length);
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        const val = cfg[key];
        const column = columns[i];
        expect(column.key).toBe(key);

        const expectedType = jsonValueType(val!);
        expect(column.type).toBe(expectedType);
      }
    });
  });

  describe('allColumnKeys(table)', () => {
    it('should return a list of all column names of a given table', async () => {
      const tableCfg = exampleTableCfg();
      await io.createOrExtendTable({ tableCfg });
      await expect(ioTools.allColumnKeys(tableCfg.key)).resolves.toEqual([
        '_hash',
        'a',
        'b',
      ]);
    });

    it('should throw an error if the table is not found', async () => {
      await expect(ioTools.allColumnKeys('unknown')).rejects.toThrow(
        'Table "unknown" not found',
      );
    });
  });

  describe('throwWhenTableUpdateIsNotCompatible', () => {
    it('is tested in io-conformance.spec.ts, createOrExtendTable', () => {});
  });

  describe('throwWhenColumnDoesNotExist', () => {
    it('should throw an error if the column does not exist', async () => {
      const tableCfg = exampleTableCfg();
      await io.createOrExtendTable({ tableCfg });
      const columns = ['nonExistentColumn'];
      await expect(
        ioTools.throwWhenColumnDoesNotExist(tableCfg.key, columns),
      ).rejects.toThrow(
        `The following columns do not exist in table "${tableCfg.key}": nonExistentColumn.`,
      );
    });

    it('should throw an error if one column in a list does not exist in the table', async () => {
      const tableCfg = exampleTableCfg();
      await io.createOrExtendTable({ tableCfg });
      const columns = ['a', 'nonExistentColumn'];
      await expect(
        ioTools.throwWhenColumnDoesNotExist(tableCfg.key, columns),
      ).rejects.toThrow(
        `The following columns do not exist in table "${tableCfg.key}": nonExistentColumn.`,
      );
    });

    it('should not throw an error if the column exists', async () => {
      const tableCfg = exampleTableCfg();
      await io.createOrExtendTable({ tableCfg });
      const columns = ['a'];
      await expect(
        ioTools.throwWhenColumnDoesNotExist(tableCfg.key, columns),
      ).resolves.not.toThrow();
    });
  });
});
