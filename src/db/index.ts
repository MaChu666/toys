import Database from "@tauri-apps/plugin-sql";

let db: Database | null = null;

/**
 * Get the database singleton instance.
 * Creates the connection on first call.
 */
export async function getDb(): Promise<Database> {
  if (!db) {
    db = await Database.load("sqlite:jizhang.db");
  }
  return db;
}

/**
 * Initialize the database: create tables, indexes, and seed categories.
 * Safe to call multiple times — uses IF NOT EXISTS / COUNT check.
 */
export async function initDatabase(): Promise<void> {
  const database = await getDb();

  // Create categories table
  await database.execute(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      parent_id INTEGER,
      icon TEXT NOT NULL DEFAULT '📦',
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (parent_id) REFERENCES categories(id)
    )
  `);

  // Create expenses table
  await database.execute(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL,
      category_id INTEGER NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `);

  // Create indexes for expenses
  await database.execute(
    "CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date)"
  );
  await database.execute(
    "CREATE INDEX IF NOT EXISTS idx_expenses_category_id ON expenses(category_id)"
  );

  // Create income_categories table
  await database.execute(`
    CREATE TABLE IF NOT EXISTS income_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      parent_id INTEGER,
      icon TEXT NOT NULL DEFAULT '💰',
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (parent_id) REFERENCES income_categories(id)
    )
  `);

  // Create incomes table
  await database.execute(`
    CREATE TABLE IF NOT EXISTS incomes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL,
      category_id INTEGER NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (category_id) REFERENCES income_categories(id)
    )
  `);

  // Create indexes for incomes
  await database.execute(
    "CREATE INDEX IF NOT EXISTS idx_incomes_date ON incomes(date)"
  );
  await database.execute(
    "CREATE INDEX IF NOT EXISTS idx_incomes_category_id ON incomes(category_id)"
  );

  // Seed categories if the table is empty
  const rows = await database.select<{ count: number }[]>(
    "SELECT COUNT(*) as count FROM categories"
  );
  if (rows[0].count === 0) {
    await seedCategories(database);
  }

  // Seed income categories if the table is empty
  const incomeCategoryRows = await database.select<{ count: number }[]>(
    "SELECT COUNT(*) as count FROM income_categories"
  );
  if (incomeCategoryRows[0].count === 0) {
    await seedIncomeCategories(database);
  }
}

interface CategoryGroup {
  name: string;
  icon: string;
  children: string[];
}

/**
 * Seed 10 parent categories with children and emoji icons.
 */
async function seedCategories(database: Database): Promise<void> {
  const groups: CategoryGroup[] = [
    { name: "餐饮美食", icon: "🍜", children: ["三餐饮食", "外卖", "零食饮品", "水果"] },
    { name: "交通出行", icon: "🚗", children: ["公交地铁", "打车", "停车过路费", "加油", "火车/飞机"] },
    { name: "居住物业", icon: "🏠", children: ["房租/房贷", "水电燃气", "物业费", "维修"] },
    { name: "购物消费", icon: "🛍️", children: ["服饰鞋包", "日用百货", "数码电子", "美妆护肤"] },
    { name: "娱乐休闲", icon: "🎬", children: ["电影演出", "运动健身", "游戏", "旅游度假"] },
    { name: "学习提升", icon: "📚", children: ["书籍", "课程培训", "考试报名"] },
    { name: "医疗健康", icon: "🏥", children: ["门诊", "药品", "体检", "住院"] },
    { name: "通讯网络", icon: "📞", children: ["手机话费", "宽带"] },
    { name: "人情社交", icon: "🤝", children: ["聚餐聚会", "礼物红包", "恋爱花费"] },
    { name: "其他", icon: "📦", children: ["快递邮寄", "杂项"] },
  ];

  for (let parentIdx = 0; parentIdx < groups.length; parentIdx++) {
    const group = groups[parentIdx];

    // Insert parent
    const parentResult = await database.execute(
      "INSERT INTO categories (name, parent_id, icon, sort_order) VALUES ($1, $2, $3, $4)",
      [group.name, null, group.icon, parentIdx]
    );
    const parentId = parentResult.lastInsertId!;

    // Insert children
    for (let childIdx = 0; childIdx < group.children.length; childIdx++) {
      await database.execute(
        "INSERT INTO categories (name, parent_id, icon, sort_order) VALUES ($1, $2, $3, $4)",
        [group.children[childIdx], parentId, group.icon, childIdx]
      );
    }
  }
}

/**
 * Seed 5 income parent categories with children and emoji icons.
 */
async function seedIncomeCategories(database: Database): Promise<void> {
  const groups: CategoryGroup[] = [
    { name: "工资薪酬", icon: "💰", children: ["工资", "奖金", "补贴"] },
    { name: "兼职外快", icon: "🆓", children: ["兼职", "稿费", "咨询费"] },
    { name: "投资收益", icon: "📈", children: ["基金", "股票", "利息"] },
    { name: "人情收入", icon: "🎁", children: ["红包", "礼物"] },
    { name: "其他收入", icon: "🏪", children: ["退款", "报销", "意外收入"] },
  ];

  for (let parentIdx = 0; parentIdx < groups.length; parentIdx++) {
    const group = groups[parentIdx];

    // Insert parent
    const parentResult = await database.execute(
      "INSERT INTO income_categories (name, parent_id, icon, sort_order) VALUES ($1, $2, $3, $4)",
      [group.name, null, group.icon, parentIdx]
    );
    const parentId = parentResult.lastInsertId!;

    // Insert children
    for (let childIdx = 0; childIdx < group.children.length; childIdx++) {
      await database.execute(
        "INSERT INTO income_categories (name, parent_id, icon, sort_order) VALUES ($1, $2, $3, $4)",
        [group.children[childIdx], parentId, group.icon, childIdx]
      );
    }
  }
}
