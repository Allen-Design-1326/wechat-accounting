const nlp = require('../../utils/nlp-parser')

const CATEGORIES = ['餐饮', '交通', '购物', '娱乐', '生活', '学习', '其他']

Page({
  data: {
    messages: [
      { type: 'bot', content: '你好！告诉我今天花了多少钱买了什么，我来帮你记账~' }
    ],
    inputValue: '',
    parsed: null,
    categories: CATEGORIES,
    fixAmount: '',
    fixCategoryIndex: 0
  },

  onInput(e) {
    this.setData({ inputValue: e.detail.value })
  },

  sendMessage() {
    const text = this.data.inputValue.trim()
    if (!text) return

    const messages = this.data.messages.concat([
      { type: 'user', content: text }
    ])
    this.setData({ messages, inputValue: '', parsed: null })

    const parsed = nlp.parse(text)

    if (parsed.isValid) {
      this.addRecord(parsed)
    } else {
      messages.push({ type: 'bot', content: '抱歉，我没识别出金额。你可以手动补全，或者换个说法试试~' })
      this.setData({
        messages,
        parsed,
        fixAmount: '',
        fixCategoryIndex: CATEGORIES.indexOf(parsed.category) >= 0 ? CATEGORIES.indexOf(parsed.category) : 0
      })
    }
  },

  addRecord(parsed) {
    const record = {
      amount: parsed.amount,
      category: parsed.category,
      item: parsed.item,
      date: parsed.date,
      note: parsed.text,
      createTime: new Date().getTime()
    }

    wx.cloud.callFunction({
      name: 'record',
      data: { action: 'add', record }
    }).then(res => {
      const msg = `已记录：${record.category} - ${record.item} - ${record.amount}元（${record.date}）`
      this.setData({
        messages: this.data.messages.concat([{ type: 'bot', content: msg }]),
        parsed: null
      })
    }).catch(err => {
      console.error(err)
      this.setData({
        messages: this.data.messages.concat([{ type: 'bot', content: '记录失败，请检查云开发配置~' }]),
        parsed: null
      })
    })
  },

  onTagTap(e) {
    const cat = e.currentTarget.dataset.category
    this.setData({ inputValue: `记一笔${cat}：` })
  },

  onFixAmount(e) {
    this.setData({ fixAmount: e.detail.value })
  },

  onFixCategory(e) {
    this.setData({ fixCategoryIndex: parseInt(e.detail.value) })
  },

  confirmFix() {
    const amount = parseFloat(this.data.fixAmount)
    if (!amount || amount <= 0) {
      wx.showToast({ title: '请输入有效金额', icon: 'none' })
      return
    }
    const parsed = this.data.parsed
    parsed.amount = amount
    parsed.category = this.data.categories[this.data.fixCategoryIndex]
    parsed.isValid = true
    this.addRecord(parsed)
  },

  cancelFix() {
    this.setData({ parsed: null })
  }
})
