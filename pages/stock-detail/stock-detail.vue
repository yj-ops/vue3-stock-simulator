<template>
  <view class="container">
    <!-- 顶部股票名、代码、icon横排 -->
    <view class="stock-header">
      <view class="left-section">
        <image src="@/static/images/back.png" class="back-icon" @click="onBack" />
      <view class="stock-title">
          <text class="name">{{ stockInfo.name }}</text>
          <text class="code">{{ stockInfo.code }}</text>
        </view>
        </view>
      <view class="header-icons">
        <image src="@/static/images/fenxiang.png" class="icon-btn" />
        <image src="@/static/images/sousuo.png" class="icon-btn" />
      </view>
        </view>

    <!-- 主行情区块 -->
    <view class="main-quote">
      <view class="price-section">
        <text class="current-price" :class="getPriceClass(stockInfo.change)">{{ stockInfo.price }}</text>
        <view class="change-info">
          <text class="change" :class="getPriceClass(stockInfo.change)">{{ stockInfo.change }}</text>
          <text class="percent" :class="getPriceClass(stockInfo.change)">{{ stockInfo.percent }}</text>
        </view>
      </view>
      
      <view class="trading-info">
        <text class="volume">成交量: {{ stockInfo.volume }}</text>
        <text class="amount">成交额: {{ stockInfo.amount }}</text>
      </view>

      <view class="market-data">
        <view class="data-row">
          <view class="data-item">
            <text class="label">今开</text>
            <text class="value">{{ stockInfo.open }}</text>
          </view>
          <view class="data-item">
            <text class="label">最高</text>
            <text class="value">{{ stockInfo.high }}</text>
          </view>
          <view class="data-item">
            <text class="label">换手率</text>
            <text class="value">{{ stockInfo.turnover }}%</text>
          </view>
        </view>
        <view class="data-row">
          <view class="data-item">
            <text class="label">昨收</text>
            <text class="value">{{ stockInfo.preClose }}</text>
          </view>
          <view class="data-item">
            <text class="label">最低</text>
            <text class="value">{{ stockInfo.low }}</text>
          </view>
          <view class="data-item">
            <text class="label">市盈率</text>
            <text class="value">{{ stockInfo.pe }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 走势图 -->
    <view class="chart-section" v-if="!loading">
      <image :src="chartImgUrl" class="chart-img" mode="aspectFit" />
    </view>

    <!-- 买卖五档 -->
    <view class="orderbook-section" v-if="orderbook.length">
      <view class="section-title">买卖档位</view>
      <view class="orderbook-table">
        <view class="orderbook-header">
          <text>买盘</text>
          <text>价格</text>
          <text>卖盘</text>
        </view>
        <view class="orderbook-row" v-for="(row, idx) in orderbook" :key="idx">
          <text class="buy-vol">{{ row.buyName }}</text>
          <text class="price" :class="getPriceClass(stockInfo.change)">{{ row.price }}</text>
          <text class="sell-vol">{{ row.sellName }}</text>
        </view>
      </view>
      </view>

    <!-- 成交明细 -->
    <view class="trade-detail-section" v-if="tradeDetail.length">
      <view class="section-title">成交明细</view>
      <view class="trade-list">
        <view class="trade-row" v-for="(row, idx) in tradeDetail" :key="idx">
          <text class="time">{{ row.time }}</text>
          <text class="price" :class="getPriceClass(stockInfo.change)">{{ row.price }}</text>
          <text class="volume">{{ row.volume }}</text>
        </view>
      </view>
    </view>

    <!-- 底部交易按钮 -->
    <view class="bottom-bar">
      <button class="trade-btn" @click="goTrade">立即交易</button>
      </view>

    <!-- 加载提示 -->
    <view v-if="loading" class="loading-mask">
      <view class="loading-content">
        <text>加载中...</text>
      </view>
    </view>
  </view>
</template>

<script>
import { getTencentQuotes } from '@/api/stock'

export default {
  data() {
    return {
      stockInfo: {},
      loading: true,
      chartImgUrl: '',
      orderbook: [],
      tradeDetail: []
    }
  },
  onLoad(options) {
    const code = options.code
    const name = options.name
    
    // 如果有名称，先设置基本信息
    if (name) {
      this.stockInfo = {
        name: decodeURIComponent(name),
        code: code
      }
    }
    
    this.fetchStockDetail(code)
    this.fetchChartImg(code)
    this.fetchOrderbook(code)
    this.fetchTradeDetail(code)
    this.refreshTimer = setInterval(() => {
      this.fetchStockDetail(code)
      this.fetchOrderbook(code)
      this.fetchTradeDetail(code)
    }, 3000)
  },
  onUnload() {
    if (this.refreshTimer) clearInterval(this.refreshTimer)
  },
  methods: {
    onBack() {
      uni.navigateBack()
    },
    getPriceClass(change) {
      if (!change) return ''
      return change > 0 ? 'up' : change < 0 ? 'down' : ''
    },
    async fetchStockDetail(code) {
      try {
        // 处理股票代码格式，确保正确的前缀
        let fullCode = code
        if (!code.startsWith('sh') && !code.startsWith('sz')) {
        const marketPrefix = code.startsWith('6') ? 'sh' : 'sz'
          fullCode = marketPrefix + code
        }
        
        const res = await getTencentQuotes([fullCode])
        const raw = res.split('\n')[0]
        if (!raw || raw.indexOf('"') === -1) return
        
        const arr = raw.split('"')[1].split('~')
        
        // 更新股票信息
        this.stockInfo = {
          name: arr[1] || this.stockInfo.name,
          code: code,
          price: arr[3] || '--',
          open: arr[5] || '--',
          high: arr[33] || '--',
          low: arr[34] || '--',
          volume: this.formatVolume(arr[36]) || '--',
          amount: this.formatAmount(arr[37]) || '--',
          preClose: arr[4] || '--',
          change: arr[31] ? Number(arr[31]).toFixed(2) : '--',
          percent: arr[32] ? (Number(arr[32]) > 0 ? '+' : '') + arr[32] + '%' : '--',
          turnover: arr[38] || '--',
          pe: arr[39] || '--'
        }
        
        this.loading = false
      } catch (e) {
        console.error('获取股票详情失败:', e)
        this.loading = false
        uni.showToast({ title: '获取数据失败', icon: 'none' })
      }
    },
    fetchChartImg(code) {
      // 处理股票代码格式
      let marketPrefix = 'sz'
      if (code.startsWith('sh') || code.startsWith('sz')) {
        marketPrefix = code.substring(0, 2)
        code = code.substring(2)
      } else if (code.startsWith('6')) {
        marketPrefix = 'sh'
      }
      
      this.chartImgUrl = `https://image.sinajs.cn/newchart/min/n/${marketPrefix}${code.slice(-6)}.gif`
    },
    async fetchOrderbook(code) {
      try {
        // 处理股票代码格式
        let fullCode = code
        if (!code.startsWith('sh') && !code.startsWith('sz')) {
        const marketPrefix = code.startsWith('6') ? 'sh' : 'sz'
          fullCode = marketPrefix + code
        }
        
        const res = await getTencentQuotes([fullCode])
        const raw = res.split('\n')[0]
        if (!raw || raw.indexOf('"') === -1) return
        
        const arr = raw.split('"')[1].split('~')
        
        // 构建买卖盘数据
        this.orderbook = []
        for (let i = 1; i <= 5; i++) {
          this.orderbook.push({
            buyName: '买' + i,
            price: arr[8 + i*2] || '--',
            sellName: '卖' + i
          })
        }
      } catch(e) {
        console.error('获取买卖盘数据失败:', e)
        this.orderbook = []
      }
    },
    async fetchTradeDetail(code) {
      // 腾讯API不直接提供分笔成交明细，这里用模拟数据结构展示
      // 如需真实数据可用第三方API或后端代理
      this.tradeDetail = [
        { time: '14:56', price: this.stockInfo.price, volume: '1000' },
        { time: '14:55', price: this.stockInfo.price, volume: '500' },
        { time: '14:54', price: this.stockInfo.price, volume: '800' }
      ]
    },
    goTrade() {
      // 跳转到交易页面，并传递股票信息
      uni.navigateTo({ 
        url: `/pages/trade/trade?code=${this.stockInfo.code}&name=${encodeURIComponent(this.stockInfo.name)}&price=${this.stockInfo.price}` 
      })
    },
    // 格式化成交量
    formatVolume(volume) {
      if (!volume) return '--'
      volume = Number(volume)
      if (isNaN(volume)) return '--'
      
      if (volume >= 100000000) {
        return (volume / 100000000).toFixed(2) + '亿'
      } else if (volume >= 10000) {
        return (volume / 10000).toFixed(2) + '万'
      }
      return volume
    },
    // 格式化成交额
    formatAmount(amount) {
      if (!amount) return '--'
      amount = Number(amount)
      if (isNaN(amount)) return '--'
      
      if (amount >= 100000000) {
        return (amount / 100000000).toFixed(2) + '亿'
      } else if (amount >= 10000) {
        return (amount / 10000).toFixed(2) + '万'
      }
      return amount
    }
  }
}
</script>

<style lang="scss" scoped>
.container {
  min-height: 100vh;
  background: #f8f9fc;
  padding-bottom: 120rpx;
}

.stock-header {
    display: flex;
    justify-content: space-between;
  align-items: center;
  padding: 30rpx 20rpx;
  background: #fff;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
  position: sticky;
  top: 0;
  z-index: 100;
}

.left-section {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.back-icon {
  width: 48rpx;
  height: 48rpx;
  padding: 6rpx;
}

.stock-title {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.name {
  font-size: 32rpx;
        font-weight: bold;
  color: #333;
}

.code {
  font-size: 24rpx;
  color: #888;
  background: rgba(0, 0, 0, 0.05);
  padding: 4rpx 12rpx;
  border-radius: 10rpx;
  display: inline-block;
}

.header-icons {
  display: flex;
  gap: 30rpx;
}

.icon-btn {
  width: 44rpx;
  height: 44rpx;
  opacity: 0.7;
}

.main-quote {
  background: #fff;
  margin: 20rpx;
  border-radius: 20rpx;
  padding: 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.price-section {
  display: flex;
  align-items: baseline;
  gap: 20rpx;
  margin-bottom: 30rpx;
}

.current-price {
  font-size: 56rpx;
        font-weight: bold;
  
  &.up {
    color: #ff4d4f;
    background: linear-gradient(90deg, #ff4d4f, #ff7875);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  
  &.down {
    color: #52c41a;
    background: linear-gradient(90deg, #52c41a, #73d13d);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
}

.change-info {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.change, .percent {
  font-size: 26rpx;
  font-weight: 500;
  padding: 6rpx 16rpx;
  border-radius: 20rpx;
  
  &.up {
    color: #fff;
    background: linear-gradient(90deg, #ff4d4f, #ff7875);
  }
  
  &.down {
    color: #fff;
    background: linear-gradient(90deg, #52c41a, #73d13d);
  }
}

.trading-info {
  display: flex;
  justify-content: space-between;
  font-size: 26rpx;
  color: #888;
  margin-bottom: 30rpx;
}

.market-data {
  background: #f8f9fc;
  border-radius: 16rpx;
  padding: 24rpx;
}

.data-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 20rpx;

  &:last-child {
    margin-bottom: 0;
}
}

.data-item {
    display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 33.33%;
}

.label {
  font-size: 24rpx;
  color: #888;
  margin-bottom: 8rpx;
}

.value {
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
}

.chart-section {
  background: #fff;
  margin: 20rpx;
  border-radius: 20rpx;
  padding: 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.chart-img {
  width: 100%;
  height: 400rpx;
  border-radius: 12rpx;
  overflow: hidden;
}

.orderbook-section, .trade-detail-section {
  background: #fff;
  margin: 20rpx;
  border-radius: 20rpx;
  padding: 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.section-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 20rpx;
  display: flex;
  align-items: center;
  
  &::before {
    content: '';
    width: 8rpx;
    height: 30rpx;
    background: #3a7bd5;
    margin-right: 16rpx;
    border-radius: 4rpx;
  }
}

.orderbook-table {
  width: 100%;
}

.orderbook-header {
  display: flex;
  justify-content: space-between;
  padding: 16rpx 0;
  border-bottom: 1px solid #f0f0f0;
  font-size: 26rpx;
  color: #888;
}

.orderbook-row {
  display: flex;
  justify-content: space-between;
  padding: 16rpx 0;
  font-size: 28rpx;
  border-bottom: 1px solid #f0f0f0;
  
  &:last-child {
    border-bottom: none;
  }
  
  .price {
    font-weight: 500;
    
    &.up {
      color: #ff4d4f;
    }
    
    &.down {
      color: #52c41a;
    }
  }
}

.trade-list {
  .trade-row {
    display: flex;
    justify-content: space-between;
    padding: 16rpx 0;
    font-size: 28rpx;
    border-bottom: 1px solid #f0f0f0;
    
    &:last-child {
      border-bottom: none;
    }
    
    .time { 
      color: #888; 
    }
    
    .price {
      font-weight: 500;
      
      &.up {
        color: #ff4d4f;
      }
      
      &.down {
        color: #52c41a;
      }
    }
    
    .volume { 
      color: #888; 
    }
  }
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #fff;
  padding: 20rpx 30rpx;
  box-shadow: 0 -2rpx 20rpx rgba(0, 0, 0, 0.08);
  z-index: 100;
}

.trade-btn {
  width: 100%;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  background: linear-gradient(90deg, #3a7bd5, #00d2ff);
  color: #fff;
  font-size: 32rpx;
  font-weight: bold;
  border-radius: 44rpx;
  border: none;
  box-shadow: 0 4rpx 20rpx rgba(58, 123, 213, 0.3);
  transition: all 0.3s;
  
  &:active {
    transform: translateY(2rpx);
    box-shadow: 0 2rpx 10rpx rgba(58, 123, 213, 0.2);
  }
}

.loading-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.9);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 200;
}

.loading-content {
  text-align: center;
  color: #666;
  font-size: 28rpx;
  background: #fff;
  padding: 30rpx 50rpx;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 30rpx rgba(0, 0, 0, 0.1);
}

.up { 
  color: #ff4d4f; 
}

.down { 
  color: #52c41a; 
}
</style> 