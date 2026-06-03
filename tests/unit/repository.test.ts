import { BaseRepository } from '../../src/repositories/base.repository';
import { Pool } from 'pg';

describe('BaseRepository', () => {
  let mockPool: jest.Mocked<Pool>;
  let mockClient: any;
  let repository: BaseRepository<any>;

  beforeEach(() => {
    mockClient = {
      query: jest.fn(),
      release: jest.fn(),
    };
    
    mockPool = {
      connect: jest.fn().mockResolvedValue(mockClient),
      query: jest.fn(),
    } as any;

    repository = new BaseRepository(mockPool, 'test_table', 'id');
  });

  describe('findAll', () => {
    it('should return all records', async () => {
      const mockRows = [
        { id: '1', name: 'Test 1' },
        { id: '2', name: 'Test 2' },
      ];
      
      mockPool.query.mockResolvedValueOnce({ rows: mockRows, rowCount: 2 });

      const result = await repository.findAll();

      expect(result).toEqual(mockRows);
      expect(mockPool.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT * FROM test_table'),
        []
      );
    });

    it('should apply filters correctly', async () => {
      const mockRows = [{ id: '1', name: 'Test 1', status: 'active' }];
      
      mockPool.query.mockResolvedValueOnce({ rows: mockRows, rowCount: 1 });

      const result = await repository.findAll({ status: 'active' });

      expect(result).toEqual(mockRows);
      expect(mockPool.query).toHaveBeenCalledWith(
        expect.stringContaining('WHERE'),
        ['active']
      );
    });
  });

  describe('findById', () => {
    it('should return a single record by id', async () => {
      const mockRow = { id: '1', name: 'Test 1' };
      
      mockPool.query.mockResolvedValueOnce({ rows: [mockRow], rowCount: 1 });

      const result = await repository.findById('1');

      expect(result).toEqual(mockRow);
      expect(mockPool.query).toHaveBeenCalledWith(
        expect.stringContaining('WHERE id = $1'),
        ['1']
      );
    });

    it('should return null when record not found', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

      const result = await repository.findById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('should create a new record', async () => {
      const newRecord = { name: 'New Test', status: 'active' };
      const createdRecord = { id: '1', ...newRecord, created_at: new Date(), updated_at: new Date() };
      
      mockPool.query.mockResolvedValueOnce({ rows: [createdRecord], rowCount: 1 });

      const result = await repository.create(newRecord);

      expect(result).toEqual(createdRecord);
      expect(mockPool.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO test_table'),
        expect.arrayContaining(['New Test', 'active'])
      );
    });
  });

  describe('update', () => {
    it('should update an existing record', async () => {
      const updateData = { name: 'Updated Test' };
      const updatedRecord = { id: '1', name: 'Updated Test', status: 'active', updated_at: new Date() };
      
      mockPool.query.mockResolvedValueOnce({ rows: [updatedRecord], rowCount: 1 });

      const result = await repository.update('1', updateData);

      expect(result).toEqual(updatedRecord);
      expect(mockPool.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE test_table'),
        expect.arrayContaining(['Updated Test', '1'])
      );
    });

    it('should return null when record not found', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

      const result = await repository.update('non-existent', { name: 'Test' });

      expect(result).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete a record and return true', async () => {
      mockPool.query.mockResolvedValueOnce({ rowCount: 1 });

      const result = await repository.delete('1');

      expect(result).toBe(true);
      expect(mockPool.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM test_table'),
        ['1']
      );
    });

    it('should return false when record not found', async () => {
      mockPool.query.mockResolvedValueOnce({ rowCount: 0 });

      const result = await repository.delete('non-existent');

      expect(result).toBe(false);
    });
  });

  describe('transaction', () => {
    it('should execute callback within a transaction', async () => {
      mockClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: '1' }], rowCount: 1 }) // query
        .mockResolvedValueOnce({}); // COMMIT

      const result = await repository.transaction(async (client) => {
        const res = await client.query('SELECT * FROM test_table');
        return res.rows;
      });

      expect(result).toEqual([{ id: '1' }]);
      expect(mockClient.query).toHaveBeenCalledWith('BEGIN');
      expect(mockClient.query).toHaveBeenCalledWith('COMMIT');
      expect(mockClient.release).toHaveBeenCalled();
    });

    it('should rollback on error', async () => {
      mockClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockRejectedValueOnce(new Error('Query failed')) // query fails
        .mockResolvedValueOnce({}); // ROLLBACK

      await expect(repository.transaction(async (client) => {
        await client.query('INVALID SQL');
      })).rejects.toThrow('Query failed');

      expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockClient.release).toHaveBeenCalled();
    });
  });
});
