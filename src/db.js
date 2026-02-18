import Dexie from 'dexie';

// 创建数据库实例
class HealthDB extends Dexie {
  constructor() {
    super('HealthRecordsDB');
    
    this.version(1).stores({
      records: '++id, type, timestamp, date'
    });
    
    this.records = this.table('records');
  }
}

const db = new HealthDB();

// 数据库操作服务
export class DBService {
  // 添加记录
  static async addRecord(recordType) {
    console.log('DBService: 添加记录 - 类型:', recordType);
    const timestamp = new Date().toISOString();
    const date = new Date().toISOString().split('T')[0];
    
    try {
      const id = await db.records.add({
        type: recordType,
        timestamp,
        date
      });
      
      console.log('DBService: 记录添加成功，ID:', id);
      return id;
    } catch (error) {
      console.error('DBService: 记录添加失败:', error);
      throw error;
    }
  }

  // 获取今日统计数据
  static async getTodayStats() {
    console.log('DBService: 获取今日统计数据');
    const today = new Date().toISOString().split('T')[0];
    console.log('DBService: 查询日期:', today);
    
    try {
      // 查询今日活动次数
      console.log('DBService: 查询活动次数');
      const activityCount = await db.records
        .where('type').equals('activity')
        .and(record => record.date === today)
        .count();
      console.log('DBService: 活动次数:', activityCount);
      
      // 查询今日喝水次数
      console.log('DBService: 查询喝水次数');
      const waterCount = await db.records
        .where('type').equals('water')
        .and(record => record.date === today)
        .count();
      console.log('DBService: 喝水次数:', waterCount);
      
      const result = { activityCount, waterCount };
      console.log('DBService: 返回统计数据:', result);
      return result;
    } catch (error) {
      console.error('DBService: 查询统计数据失败:', error);
      throw error;
    }
  }

  // 获取最近一周数据
  static async getWeeklyStats() {
    console.log('DBService: 获取最近一周数据');
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const oneWeekAgoStr = oneWeekAgo.toISOString().split('T')[0];
    console.log('DBService: 查询起始日期:', oneWeekAgoStr);
    
    try {
      // 获取一周内的所有记录
      const records = await db.records
        .where('date').aboveOrEqual(oneWeekAgoStr)
        .toArray();
      
      console.log('DBService: 查询到记录数:', records.length);
      
      // 按日期分组统计
      const stats = {};
      records.forEach(record => {
        if (!stats[record.date]) {
          stats[record.date] = { activity: 0, water: 0 };
        }
        stats[record.date][record.type]++;
      });
      
      // 转换为数组格式并按日期倒序排列
      const result = Object.entries(stats)
        .map(([date, counts]) => ({
          date,
          activityCount: counts.activity,
          waterCount: counts.water
        }))
        .sort((a, b) => b.date.localeCompare(a.date));
      
      console.log('DBService: 周统计数据:', result);
      return result;
    } catch (error) {
      console.error('DBService: 查询周数据失败:', error);
      throw error;
    }
  }

  // 初始化数据库
  static async initDatabase() {
    try {
      console.log('DBService: 初始化数据库');
      // Dexie 会自动创建数据库
      await db.open();
      console.log('DBService: 数据库初始化成功');
    } catch (error) {
      console.error('DBService: 数据库初始化失败:', error);
      throw error;
    }
  }
}

export default db;