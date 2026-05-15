const nlp = require('../../utils/nlp-parser')

const CATEGORY_COLORS = {
  餐饮: '#ff9500',
  交通: '#007aff',
  购物: '#ff2d55',
  娱乐: '#af52de',
  生活: '#34c759',
  学习: '#5856d6',
  其他: '#8e8e93'
}

const CATEGORY_ICONS = {
  餐饮: '餐',
  交通: '交',
  购物: '购',
  娱乐: '娱',
  生活: '生',
  学习: '学',
  其他: '支'
}

Page({
  data: {
    records: [],
    groupedRecords: [],
    monthTotal: '0.00',
    categoryStats: [],
    categoryColor: CATEGORY_COLORS,
    categoryIcon: CATEGORY_ICONS
  },

  onLoad() {
    this.loadRecords()
  },

  onPullDownRefresh() {
    this.loadRecords().finally(() => {
      wx.stopPullDownRefresh()
    })
  },

  onShow() {
    this.loadRecords()
  },

  loadRecords() {
    const now = new Date()
    const start = `${now.getFullYear()}-${nlp.formatDate(now).slice(5, 7)}-01`
    const end = `${now.getFullYear()}-${nlp.formatDate(now).slice(5, 7)}-31`

    return wx.cloud.callFunction({
      name: 'record',
      data: { action: 'list', start, end }
    }).then(res => {
      const records = res.result.data || []
      this.processData(records)
    }).catch(err => {
      console.error(err)
      wx.showToast({ title: '加载失败', icon: 'none' })
    })
  },

  processData(records) {
    // 按日期分组
    const groupMap = {}
    const catMap = {}
    let total = 0

    for (const r of records) {
      total += r.amount
      if (!groupMap[r.date]) {
        groupMap[r.date] = { date: r.date, list: [], dayTotal: 0 }
      }
      groupMap[r.date].list.push(r)
      groupMap[r.date].dayTotal += r.amount

      if (!catMap[r.category]) {
        catMap[r.category] = { category: r.category, total: 0, color: CATEGORY_COLORS[r.category] || '#999' }
      }
      catMap[r.category].total += r.amount
    }

    const groupedRecords = Object.values(groupMap).sort((a, b) => b.date.localeCompare(a.date))
    for (const g of groupedRecords) {
      g.list.sort((a, b) => b.createTime - a.createTime)
      g.dayTotal = g.dayTotal.toFixed(2)
    }

    const categoryStats = Object.values(catMap).sort((a, b) => b.total - a.total)
    for (const c of categoryStats) {
      c.total = c.total.toFixed(2)
    }

    this.setData({
      records,
      groupedRecords,
      monthTotal: total.toFixed(2),
      categoryStats
    })
  },

  showActions(e) {
    const id = e.currentTarget.dataset.id
    wx.showActionSheet({
      itemList: ['删除'],
      itemColor: '#ff3b30',
      success: (res) => {
        if (res.tapIndex === 0) {
          this.deleteRecord(id)
        }
      }
    })
  },

  deleteRecord(id) {
    wx.cloud.callFunction({
      name: 'record',
      data: { action: 'delete', id }
    }).then(() => {
      wx.showToast({ title: '已删除' })
      this.loadRecords()
    }).catch(err => {
      console.error(err)
      wx.showToast({ title: '删除失败', icon: 'none' })
    })
  }
})
