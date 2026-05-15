const CATEGORY_MAP = {
  餐饮: ['咖啡', '奶茶', '饭', '午餐', '晚餐', '早餐', '夜宵', '火锅', '烧烤', '外卖', '餐厅', '食堂', '面包', '蛋糕', '零食', '水果', '饮料', '可乐', '星巴克', '瑞幸'],
  交通: ['打车', '出租车', '滴滴', '地铁', '公交', '公交车', '高铁', '火车', '飞机', '加油', '停车费', '过路费', '共享单车', '电动车'],
  购物: ['衣服', '裤子', '鞋', '鞋子', '包', '包包', '超市', '便利店', '淘宝', '京东', '拼多多', '买菜', '日用品', '化妆品', '护肤品', '洗发水', '纸巾'],
  娱乐: ['电影', '游戏', 'KTV', '唱K', '旅游', '旅行', '门票', '会员', '视频', '音乐', '演唱会', '剧本杀', '密室'],
  生活: ['房租', '水电', '电费', '水费', '燃气费', '话费', '宽带', '物业', '保险', '理发', '美容', '健身', '医院', '药', '挂号'],
  学习: ['书', '教材', '课程', '培训', '考试', '报名', '文具', '打印'],
  其他: []
}

const CN_NUMBERS = {
  一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5,
  六: 6, 七: 7, 八: 8, 九: 9, 十: 10,
  百: 100, 千: 1000
}

function parseChineseNumber(str) {
  if (!str) return null
  if (/^\d+(\.\d+)?$/.test(str)) return parseFloat(str)

  let result = 0
  let section = 0
  let number = 0
  let secUnit = false

  for (let i = 0; i < str.length; i++) {
    const ch = str[i]
    const num = CN_NUMBERS[ch]
    if (num !== undefined) {
      if (num >= 10) {
        if (secUnit) {
          section = section + number * num
        } else {
          section = (section + number) * num
        }
        number = 0
        secUnit = false
      } else {
        number = num
      }
    }
  }
  return section + number || null
}

function extractAmount(text) {
  // 匹配 "50元", "50.5块", "50", "五十元"
  const patterns = [
    /(\d+(?:\.\d+)?)\s*[元块圆]/,
    /花了\s*(\d+(?:\.\d+)?)/,
    /消费\s*(\d+(?:\.\d+)?)/,
    /([一二两三四五六七八九十百千]+)\s*[元块圆]/
  ]
  for (const p of patterns) {
    const m = text.match(p)
    if (m) {
      const n = parseChineseNumber(m[1])
      if (n) return n
    }
  }
  return null
}

function extractCategory(text) {
  for (const [cat, keywords] of Object.entries(CATEGORY_MAP)) {
    for (const kw of keywords) {
      if (text.includes(kw)) return cat
    }
  }
  return '其他'
}

function extractItem(text, category) {
  // 买了XX
  let m = text.match(/买了\s*([^，。！？\d元块]+)/)
  if (m) return m[1].trim()

  // 在XX上花了
  m = text.match(/在\s*([^，。！？]+?)\s*上?\s*花了/)
  if (m) return m[1].trim()

  // XX花了
  m = text.match(/([^，。！？\d]+?)\s*花了/)
  if (m) {
    const s = m[1].trim()
    if (s.length > 0 && !/^(我|今天|昨天|前天)$/.test(s)) return s
  }

  // 根据分类关键词反推物品
  const keywords = CATEGORY_MAP[category] || []
  for (const kw of keywords) {
    if (text.includes(kw)) return kw
  }

  return '其他支出'
}

function extractDate(text) {
  const today = new Date()
  if (text.includes('前天')) {
    const d = new Date(today)
    d.setDate(d.getDate() - 2)
    return formatDate(d)
  }
  if (text.includes('昨天')) {
    const d = new Date(today)
    d.setDate(d.getDate() - 1)
    return formatDate(d)
  }
  if (text.includes('今天') || text.includes('刚才') || text.includes('刚刚')) {
    return formatDate(today)
  }

  const m = text.match(/(\d{1,2})月(\d{1,2})日/)
  if (m) {
    const year = today.getFullYear()
    return `${year}-${pad(m[1])}-${pad(m[2])}`
  }

  return formatDate(today)
}

function formatDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function pad(n) {
  return n < 10 ? '0' + n : n
}

function parse(text) {
  const amount = extractAmount(text)
  const category = extractCategory(text)
  const item = extractItem(text, category)
  const date = extractDate(text)

  return {
    text,
    amount,
    category,
    item,
    date,
    isValid: amount !== null && amount > 0
  }
}

module.exports = {
  parse,
  CATEGORY_MAP,
  formatDate
}
