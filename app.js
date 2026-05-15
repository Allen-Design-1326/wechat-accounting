App({
  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        // 替换为你的云开发环境ID
        env: 'cloud1-d7g14m26c08badd5e', 
        traceUser: true
      })
    }
  },
  globalData: {
    userInfo: null
  }
})