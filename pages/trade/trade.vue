<template>
  <view class="trade-container">
    <!-- 账户信息 -->
    <view class="account-info">
      <view class="balance-section">
        <text class="label">总资产(元)</text>
        <text class="amount">{{ totalAssets }}</text>
      </view>
      <view class="account-details">
        <view class="detail-item">
          <text class="label">可用资金</text>
          <text class="value">{{ availableFunds }}</text>
        </view>
        <view class="detail-item">
        <text class="label">持仓市值</text>
          <text class="value">{{ positionValue }}</text>
        </view>
      </view>
    </view>

    <!-- 交易操作区 -->
    <view class="trade-section">
      <view class="trade-tabs">
        <view 
          v-for="(tab, index) in tradeTabs" 
          :key="index"
          :class="['tab-item', { active: currentTab === index }]"
          @click="switchTab(index)"
        >
          {{ tab }}
        </view>
      </view>

      <!-- 股票搜索 -->
      <view class="stock-search">
        <uv-input
          v-model="stockCode"
          placeholder="请输入股票代码/名称"
          :clearable="true"
          @confirm="searchStock"
        >
          <template slot="suffix">
            <uv-icon name="search" size="20"></uv-icon>
          </template>
        </uv-input>
      </view>

      <!-- 股票信息 -->
      <view class="stock-info" v-if="currentStock">
        <view class="stock-header">
          <view class="stock-basic">
            <text class="name">{{ currentStock.name }}</text>
            <text class="code">{{ currentStock.code }}</text>
          </view>
          <view class="stock-price">
            <text class="current-price" :class="getPriceClass(currentStock.change)">
              {{ currentStock.price }}
            </text>
            <text class="change" :class="getPriceClass(currentStock.change)">
              {{ currentStock.change >= 0 ? '+' : ''}}{{ currentStock.change }}%
            </text>
          </view>
        </view>
      </view>

      <!-- 交易面板 -->
      <view class="trade-panel">
        <!-- 买入/卖出数量 -->
        <view class="quantity-section">
          <text class="label">{{ currentTab === 0 ? '买入' : '卖出' }}数量</text>
          <view class="quantity-input">
            <uv-number-box
              v-model="quantity"
              :min="100"
              :max="1000000"
              :step="100"
              :integer="true"
            ></uv-number-box>
            <text class="unit">股</text>
          </view>
        </view>

        <!-- 价格输入 -->
        <view class="price-section">
          <text class="label">委托价格</text>
          <view class="price-input">
            <uv-input
              v-model="price"
              type="number"
              :clearable="true"
              placeholder="请输入价格"
            ></uv-input>
            <text class="unit">元</text>
        </view>
      </view>

        <!-- 交易金额 -->
        <view class="amount-section">
          <text class="label">交易金额</text>
          <text class="amount">{{ calculateAmount }}</text>
      </view>

        <!-- 交易按钮 -->
        <view class="trade-button">
          <uv-button
            :type="currentTab === 0 ? 'error' : 'success'"
            :text="currentTab === 0 ? '买入' : '卖出'"
          @click="handleTrade"
          ></uv-button>
        </view>
      </view>
    </view>

    <!-- 持仓/委托列表 -->
    <view class="list-section">
      <view class="list-tabs">
        <view 
          v-for="(tab, index) in listTabs" 
          :key="index"
          :class="['list-tab', { active: currentListTab === index }]"
          @click="switchListTab(index)"
        >
          {{ tab }}
        </view>
      </view>

      <!-- 持仓列表 -->
      <view class="position-list" v-if="currentListTab === 0">
        <view class="list-item" v-for="(item, index) in positions" :key="index" @click="selectPositionStock(item)">
          <view class="item-left">
            <text class="stock-name">{{ item.name }}</text>
            <text class="stock-code">{{ item.code }}</text>
          </view>
          <view class="item-right">
            <text class="profit" :class="getPriceClass(item.profit)">
              {{ item.profit >= 0 ? '+' : ''}}{{ item.profit }}%
            </text>
            <text class="position">持仓 {{ item.volume }}股</text>
          </view>
        </view>
      </view>

      <!-- 委托列表 -->
      <view class="order-list" v-if="currentListTab === 1">
        <view class="list-item" v-for="(item, index) in orders" :key="index">
          <view class="item-left">
            <text class="stock-name">{{ item.name }}</text>
            <text class="order-type" :class="item.type === '买入' ? 'buy' : 'sell'">
              {{ item.type }}
            </text>
          </view>
          <view class="item-right">
            <text class="order-price">{{ item.price }}元 × {{ item.volume }}股</text>
            <text class="order-status">{{ item.status }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { getStorage, removeStorage, STORAGE_KEYS } from '@/utils/storage'
import { 
  getTencentQuotes, 
  parseTencentQuote, 
  initWebSocket, 
  subscribeStock, 
  unsubscribeStock,
  getUserHoldings,
  executeTrade 
} from '@/api/stock'

export default {
  /**
   * 组件数据
   */
  data() {
    return {
      totalAssets: '0.00',
      availableFunds: '0.00',
      positionValue: '0.00',
      tradeTabs: ['买入', '卖出'],
      currentTab: 0,
      listTabs: ['持仓', '委托'],
      currentListTab: 0,
      stockCode: '',
      currentStock: null,
      quantity: 100,
      price: '',
      positions: [],
      orders: [],
      userData: null,
      isLoading: false,
      updateTimer: null,
      ws: null,
      totalProfit: '0.00'
    }
  },

  computed: {
    calculateAmount() {
      if (!this.price || !this.quantity) return '0.00'
      return (this.price * this.quantity).toFixed(2)
    }
  },
  
  onLoad() {
    // 获取用户信息
    this.userData = getStorage(STORAGE_KEYS.TOKEN)
    if (!this.userData) {
      uni.showToast({
        title: '请先登录',
        icon: 'none'
      })
      uni.navigateTo({
        url: '/pages/user/login'
      })
      return
    }
    
    console.log('当前登录用户:', this.userData)
    
    // 获取用户资产信息
    this.getUserAssetInfo()
    
    // 获取持仓数据
    this.loadHoldings()
    
    // 设置定时更新
    this.updateTimer = setInterval(() => {
      this.updatePositionData()
    }, 3000)
  },
  
  // 页面显示时触发
  onShow() {
    // 检查用户是否变更
    const currentUser = getStorage(STORAGE_KEYS.TOKEN)
    
    // 如果用户已登录且用户ID发生变化，重新加载数据
    if (this.userData && currentUser && this.userData.userId !== currentUser.userId) {
      console.log('用户已切换，重新加载数据')
      this.userData = currentUser
      
      // 重新获取资产和持仓数据
      this.getUserAssetInfo()
      this.loadHoldings()
    }
  },
  
  onUnload() {
    // 清理定时器
    if (this.updateTimer) {
      clearInterval(this.updateTimer)
    }
  },

  methods: {
    /**
     * 获取用户资产信息
     */
    async getUserAssetInfo() {
      try {
        // 确保使用当前用户ID和token
        const currentUser = getStorage(STORAGE_KEYS.TOKEN)
        const userId = currentUser ? currentUser.userId : this.userData.userId
        const token = currentUser ? currentUser.token : this.userData.token
        
        // 调用云函数获取用户资产信息
        const res = await uniCloud.callFunction({
          name: 'get-user-assets',
          data: { 
            userId: userId,
            token: token
          }
        })
        
        if (res.result && res.result.code === 0) {
          const assetData = res.result.data
          this.availableFunds = assetData.availableFunds || '0.00'
          this.totalAssets = assetData.totalAssets || '0.00'
          this.totalProfit = assetData.totalProfit || '0.00'
          this.positionValue = assetData.positionValue || '0.00'
          
          console.log('获取到的资产信息:', assetData)
        } else {
          console.error('获取用户资产信息失败:', res.result)
          // 使用默认值
          this.availableFunds = '0.00'
          this.totalAssets = '0.00'
          this.totalProfit = '0.00'
          this.positionValue = '0.00'
        }
      } catch (error) {
        console.error('获取用户资产信息失败:', error)
        // 使用默认值
        this.availableFunds = '0.00'
        this.totalAssets = '0.00'
        this.totalProfit = '0.00'
        this.positionValue = '0.00'
      }
    },
    
    /**
     * 选择持仓股票
     */
    selectPositionStock(stock) {
      this.stockCode = stock.code
      this.currentStock = {
        name: stock.name,
        code: stock.code,
        price: stock.price,
        change: stock.profit
      }
      this.price = stock.price.toFixed(2)
      
      // 如果是卖出，默认设置为持仓数量
      if (this.currentTab === 1) {
        this.quantity = stock.volume
      }
    },
  
    /**
     * 更新持仓数据
     */
    async updatePositionData() {
      if (this.positions.length === 0) return
      
      try {
        // 获取所有持仓股票的代码
        const codes = this.positions.map(item => item.code)
        
        // 获取实时行情
        const quotesRes = await getTencentQuotes(codes)
        
        if (quotesRes) {
          const stockDataList = quotesRes.split('\n').filter(Boolean)
          
          // 更新持仓数据
          stockDataList.forEach(stockData => {
            try {
              const data = stockData.split('"')[1].split('~')
              const stockCode = data[2]
              const currentPrice = Number(data[3])
              
              // 查找并更新对应的持仓
              const position = this.positions.find(p => p.code === stockCode)
              if (position) {
                position.price = currentPrice
                position.profit = ((currentPrice - position.costPrice) / position.costPrice * 100).toFixed(2)
              }
            } catch (e) {
              console.error('解析股票数据失败:', e)
            }
          })
          
          // 更新总资产和持仓市值
          this.updateAssetValues()
        }
      } catch (error) {
        console.error('更新持仓数据失败:', error)
      }
    },

    /**
     * 更新资产价值
     */
    updateAssetValues() {
      let totalPositionValue = 0
      this.positions.forEach(position => {
        totalPositionValue += position.price * position.volume
      })
      
      this.positionValue = totalPositionValue.toFixed(2)
      
      // 更新总资产 = 持仓市值 + 可用资金
      const totalAssets = (totalPositionValue + parseFloat(this.availableFunds)).toFixed(2)
      
      // 仅更新本地数据，不调用云函数
      if (totalAssets !== this.totalAssets) {
        this.totalAssets = totalAssets
        // 不调用getUserAssetInfo，避免修改云数据库
        // this.getUserAssetInfo()
      }
    },

    /**
     * 更新用户资产到云数据库
     */
    async updateUserAssets() {
      try {
        // 调用get-user-assets云函数而不是直接更新
        await uniCloud.callFunction({
          name: 'get-user-assets',
          data: {
            userId: this.userData.userId,
            token: this.userData.token
          }
        })
        
        console.log('用户资产已更新')
      } catch (error) {
        console.error('更新用户资产失败:', error)
      }
    },

    /**
     * 加载持仓数据
     */
    async loadHoldings() {
      try {
        this.isLoading = true
        
        // 确保使用当前用户ID
        const currentUser = getStorage(STORAGE_KEYS.TOKEN)
        const userId = currentUser ? currentUser.userId : this.userData.userId
        
        // 调用云函数获取持仓数据
        const res = await uniCloud.callFunction({
          name: 'get-user-holdings',
          data: { 
            userId: userId
          }
        })
        
        if (res.result && res.result.code === 0) {
          this.positions = res.result.data || []
          console.log('持仓数据:', this.positions)
        } else {
          console.error('获取持仓数据失败:', res.result)
          this.positions = []
        }
        
        // 更新资产值
        this.updateAssetValues()
      } catch (error) {
        console.error('加载持仓失败:', error)
        uni.showToast({
          title: '加载持仓失败',
          icon: 'none'
        })
      } finally {
        this.isLoading = false
      }
    },

    /**
     * 搜索股票
     */
    async searchStock() {
      if (!this.stockCode) {
        uni.showToast({
          title: '请输入股票代码',
          icon: 'none'
        })
        return
      }
      
      try {
        this.isLoading = true
        
        // 处理股票代码格式
        let code = this.stockCode
        if (!/^(sh|sz|hk)/.test(code)) {
          // 如果没有市场前缀，添加默认前缀
          if (/^6\d{5}$/.test(code)) {
            code = 'sh' + code
          } else if (/^[03]\d{5}$/.test(code)) {
            code = 'sz' + code
          } else if (/^\d{5}$/.test(code)) {
            code = 'hk' + code
          }
        }
        
        const response = await getTencentQuotes(code)
        if (response) {
          try {
            const stockData = parseTencentQuote(response)
            this.currentStock = stockData
            
            // 设置默认价格为当前价格
            this.price = stockData.price.toFixed(2)
          } catch (e) {
            console.error('解析股票数据失败:', e)
            uni.showToast({
              title: '未找到该股票',
              icon: 'none'
            })
          }
        }
      } catch (error) {
        console.error('搜索股票失败:', error)
        uni.showToast({
          title: '搜索股票失败',
          icon: 'none'
        })
      } finally {
        this.isLoading = false
      }
    },

    /**
     * 执行交易
     */
    async handleTrade() {
      if (!this.validateTrade()) return
      
      try {
        this.isLoading = true
        
        // 确保使用当前用户ID和token
        const currentUser = getStorage(STORAGE_KEYS.TOKEN)
        const userId = currentUser ? currentUser.userId : this.userData.userId
        const token = currentUser ? currentUser.token : this.userData.token
        
        const tradeParams = {
          userId: userId,
          token: token,
          stockCode: this.currentStock.code,
          stockName: this.currentStock.name,
          type: this.currentTab === 0 ? 'buy' : 'sell',
          price: parseFloat(this.price),
          quantity: parseInt(this.quantity),
          amount: parseFloat(this.calculateAmount)
        }
        
        console.log('交易参数:', tradeParams)
        
        // 调用云函数执行交易
        const res = await uniCloud.callFunction({
          name: 'execute-trade',
          data: tradeParams
        })
        
        console.log('交易结果:', res)
        
        if (res.result && res.result.code === 0) {
          uni.showToast({
            title: '交易成功',
            icon: 'success'
          })
          
          // 刷新用户资产信息
          await this.getUserAssetInfo()
          
          // 刷新持仓数据
          await this.loadHoldings()
          
          // 清空表单
          this.quantity = 100
          this.price = ''
          this.currentStock = null
          this.stockCode = ''
        } else {
          uni.showToast({
            title: res.result?.msg || '交易失败',
            icon: 'none'
          })
        }
      } catch (error) {
        console.error('交易执行失败:', error)
        uni.showToast({
          title: error.message || '交易失败',
          icon: 'none'
        })
      } finally {
        this.isLoading = false
      }
    },

    /**
     * 验证交易参数
     */
    validateTrade() {
      if (!this.currentStock) {
        uni.showToast({
          title: '请先选择股票',
          icon: 'none'
        })
        return false
      }
      
      if (!this.price || !this.quantity) {
        uni.showToast({
          title: '请输入价格和数量',
          icon: 'none'
        })
        return false
      }
      
      const amount = parseFloat(this.calculateAmount)
      if (this.currentTab === 0 && amount > parseFloat(this.availableFunds)) {
        uni.showToast({
          title: '可用资金不足',
          icon: 'none'
        })
        return false
      }
      
      if (this.currentTab === 1) {
        const position = this.positions.find(p => p.code === this.currentStock.code)
        if (!position || position.volume < this.quantity) {
          uni.showToast({
            title: '可用持仓不足',
            icon: 'none'
          })
          return false
        }
      }
      
      return true
    },
    
    /**
     * 切换交易类型
     */
    switchTab(index) {
      this.currentTab = index
    },

    /**
     * 切换列表类型
     */
    switchListTab(index) {
      this.currentListTab = index
    },
    
    /**
     * 获取价格类
     */
    getPriceClass(change) {
      if (!change) return ''
      return parseFloat(change) >= 0 ? 'up' : 'down'
    }
  }
}
</script>

<style lang="scss" scoped>
.trade-container {
  min-height: 100vh;
  background: #f8f9fc;
  padding: 20rpx;
}

.account-info {
  background: linear-gradient(135deg, #3a7bd5, #00d2ff);
  border-radius: 20rpx;
  padding: 40rpx 30rpx;
  margin-bottom: 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.1);
  color: #fff;
}

.balance-section {
  margin-bottom: 30rpx;
    
  .label {
    font-size: 28rpx;
    color: rgba(255, 255, 255, 0.9);
    }
    
  .amount {
    display: block;
    font-size: 52rpx;
      font-weight: bold;
    color: #fff;
    margin-top: 10rpx;
    text-shadow: 0 1rpx 2rpx rgba(0, 0, 0, 0.1);
    }
  }
  
.account-details {
    display: flex;
    justify-content: space-between;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 16rpx;
  padding: 20rpx 30rpx;
  backdrop-filter: blur(10rpx);
    
  .detail-item {
      .label {
        font-size: 24rpx;
      color: rgba(255, 255, 255, 0.9);
      }
      
      .value {
      display: block;
        font-size: 32rpx;
      color: #fff;
      margin-top: 8rpx;
      font-weight: 500;
    }
  }
}

.trade-section {
  background: #fff;
  border-radius: 20rpx;
  padding: 40rpx 30rpx;
  margin-bottom: 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}
  
.trade-tabs {
    display: flex;
  margin-bottom: 40rpx;
  background: #f5f7fa;
  border-radius: 16rpx;
  padding: 6rpx;
    
    .tab-item {
      flex: 1;
      text-align: center;
    font-size: 32rpx;
    color: #666;
      padding: 20rpx 0;
      position: relative;
    transition: all 0.3s;
    border-radius: 12rpx;
      
      &.active {
      color: #fff;
        font-weight: bold;
      background: #3a7bd5;
      box-shadow: 0 4rpx 10rpx rgba(58, 123, 213, 0.3);
        
        &::after {
        display: none;
        }
      }
    }
  }
  
.stock-search {
  margin-bottom: 40rpx;
}

.stock-info {
  margin-bottom: 40rpx;
  background: #f5f7fa;
  padding: 30rpx;
  border-radius: 16rpx;
  
  .stock-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
  }
  
  .stock-basic {
    .name {
      font-size: 34rpx;
      font-weight: bold;
      color: #333;
    }
    
    .code {
      font-size: 24rpx;
      color: #666;
      margin-left: 10rpx;
      background: rgba(0, 0, 0, 0.05);
      padding: 4rpx 12rpx;
      border-radius: 10rpx;
    }
  }
  
  .stock-price {
    text-align: right;
    
    .current-price {
      font-size: 40rpx;
      font-weight: bold;
      
      &.up {
        color: #ff4d4f;
            }
            
      &.down {
        color: #52c41a;
      }
    }
    
    .change {
      font-size: 24rpx;
      margin-left: 10rpx;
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
  }
}

.trade-panel {
  .quantity-section,
  .price-section,
  .amount-section {
    margin-bottom: 40rpx;
    
    .label {
      font-size: 28rpx;
      color: #666;
      margin-bottom: 16rpx;
      display: block;
    }
  }
  
  .quantity-input,
  .price-input {
    display: flex;
    align-items: center;
    
    .unit {
      margin-left: 20rpx;
      font-size: 28rpx;
      color: #666;
    }
    }
    
  .amount-section {
    background: #f5f7fa;
    padding: 24rpx 30rpx;
    border-radius: 16rpx;
    
    .amount {
      font-size: 36rpx;
      color: #333;
      font-weight: bold;
    }
    }
  
  .trade-button {
    margin-top: 40rpx;
  }
  }
  
.list-section {
  background: #fff;
  border-radius: 20rpx;
  padding: 40rpx 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.list-tabs {
  display: flex;
  margin-bottom: 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
  
  .list-tab {
    margin-right: 40rpx;
    padding: 20rpx 0;
    font-size: 28rpx;
    color: #666;
    position: relative;
    transition: all 0.3s;
    
    &.active {
      color: #3a7bd5;
      font-weight: bold;
      
      &::after {
        content: '';
        position: absolute;
        bottom: -1rpx;
        left: 0;
        width: 100%;
        height: 4rpx;
        background: #3a7bd5;
        border-radius: 2rpx;
      }
    }
  }
}

.list-item {
      display: flex;
  justify-content: space-between;
      align-items: center;
  padding: 30rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
  transition: background-color 0.2s;
      
  &:last-child {
    border-bottom: none;
  }
  
  &:active {
    background-color: #f9f9f9;
  }
  
  .item-left {
      .stock-name {
      font-size: 30rpx;
        color: #333;
      font-weight: 500;
      }
      
    .stock-code,
    .order-type {
        font-size: 24rpx;
      color: #666;
      margin-left: 10rpx;
    }
    
    .order-type {
      padding: 4rpx 16rpx;
      border-radius: 20rpx;
      
      &.buy {
        color: #fff;
        background: linear-gradient(90deg, #ff4d4f, #ff7875);
      }
      
      &.sell {
        color: #fff;
        background: linear-gradient(90deg, #52c41a, #73d13d);
      }
    }
  }
  
  .item-right {
    text-align: right;
    
    .profit {
      font-size: 30rpx;
      font-weight: bold;
      
      &.up {
        color: #ff4d4f;
      }
      
      &.down {
        color: #52c41a;
      }
    }
    
    .position,
    .order-price,
    .order-status {
          font-size: 24rpx;
          color: #666;
      display: block;
      margin-top: 6rpx;
    }
  }
}
</style> 