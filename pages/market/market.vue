<template>
  <view class="container">
    <!-- 主要分类标签页 -->
    <view class="main-tabs">
      <view 
        class="tab-item" 
        :class="{active: currentMainTab===0}"
        @click="currentMainTab=0"
      >行情</view>
      <view 
        class="tab-item" 
        :class="{active: currentMainTab===1}"
        @click="currentMainTab=1"
      >自选</view>
    </view>

    <!-- 行情页内容 -->
    <view v-if="currentMainTab===0">
      <!-- 搜索框 -->
      <view class="search-bar" @click="navigateToSearch">
        <view class="search-input">
          <u-icon name="search" size="32" color="#999"></u-icon>
          <text class="placeholder">搜索股票/英文/代码</text>
        </view>
      </view>
      
      <!-- 子分类标签栏 -->
      <scroll-view class="sub-tabs" scroll-x>
        <view 
          class="sub-tab-item" 
          v-for="(tab,index) in subTabs" 
          :key="index"
          :class="{active: subTabIndex===index}"
          @click="subTabIndex=index"
        >{{tab}}</view>
      </scroll-view>

      <!-- 大盘指数区域 -->
      <view class="market-index">
        <view 
          class="index-item" 
          v-for="item in marketIndex" 
          :key="item.code"
        >
          <text class="name">{{item.name}}</text>
          <text class="value">{{item.value}}</text>
          <text class="change" :class="item.change >= 0 ? 'up' : 'down'">
            {{item.change >= 0 ? '+' : ''}}{{item.change}}%
          </text>
        </view>
      </view>

      <!-- 大盘异动区域 -->
      <view class="market-trend">
        <view class="trend-title">大盘异动</view>
        <view class="trend-chart">
          <image :src="marketTrendUrl" mode="widthFix" class="trend-img" />
        </view>
      </view>

      <!-- 市场个股异动区域 -->
      <view class="hot-section">
        <view class="hot-title">个股异动</view>
        <view class="hot-list">
          <view 
            class="hot-item" 
            v-for="item in abnormalStocks" 
            :key="item.code" 
            @click="onStockClick(item)"
          >
            <view class="hot-label">{{ item.name }}</view>
            <view class="hot-price" :class="getPriceClass(item.change)">
              {{ item.price }}
            </view>
            <view class="hot-change" :class="getPriceClass(item.change)">
              {{ item.change >= 0 ? '+' : ''}}{{ item.change }}%
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 自选股页面内容 -->
    <view v-else>
      <!-- 自选股导航栏 -->
      <view class="self-navbar">
        <view class="self-tab" :class="{active: selfTab===0}" @click="selfTab=0">
          全部
        </view>
        <view class="self-icons">
          <u-icon name="plus" size="32" color="#666" @click="navigateToSearch" />
          <u-icon name="search" size="32" color="#666" @click="navigateToSearch" />
        </view>
      </view>

      <!-- 自选股列表 -->
      <view v-if="selfTab===0">
        <view class="self-table">
          <!-- 表格头部 -->
          <view class="self-table-header">
            <text>名称</text>
            <text>现价</text>
            <text>涨跌额</text>
            <text>涨跌幅</text>
          </view>
          
          <!-- 加载中提示 -->
          <view class="loading-state" v-if="isLoading">
            <u-loading></u-loading>
            <text>加载中...</text>
          </view>
          
          <!-- 空状态提示 -->
          <view class="empty-state" v-if="favoriteList.length === 0 && !isLoading">
            <image class="empty-image" src="/static/images/empty.png" mode="aspectFit"></image>
            <text class="empty-text">暂无自选股</text>
            <button class="add-btn" @click="navigateToSearch">添加自选股</button>
          </view>
          
          <!-- 股票列表 -->
          <view class="stock-list-wrapper" v-if="favoriteList.length > 0">
          <view 
            class="self-table-row" 
            v-for="item in favoriteList" 
            :key="item.stock_code" 
            @click="onStockClick(item)"
          >
            <text class="name">{{ item.stock_name }}</text>
            <text class="price" :class="getPriceClass(item.priceChange)">
              {{ item.price }}
            </text>
            <text class="change" :class="getPriceClass(item.priceChange)">
              {{ item.change }}
            </text>
            <text class="percent" :class="getPriceClass(item.priceChange)">
              {{ item.percent }}
            </text>
            </view>
          </view>
        </view>
        <!-- 添加自选股按钮 -->
        <view class="add-btn-bottom" v-if="favoriteList.length > 0">
          <button class="add-btn-main-bottom" @click="navigateToSearch">
            ＋ 添加自选股
          </button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { formatPrice, formatChange } from '@/utils/common'
import { getTencentQuotes, parseTencentQuote } from '@/api/stock'
import { getStorage, STORAGE_KEYS } from '@/utils/storage'
import qihuo from '@/static/images/qihuo.png'
import waihui from '@/static/images/waihui.png'
import hushen from '@/static/images/hushen.png'
import ganggu from '@/static/images/ganggu.png'
import meigu from '@/static/images/meigu.png'
import jijin from '@/static/images/jijin.png'

export default {
  data() {
    return {
      currentMainTab: 0,     // 当前主标签页：0-行情，1-自选
      subTabs: ["A股", "全球", "B股", "C股", "E*F", "期货", "..."], // 子标签列表
      subTabIndex: 0,        // 当前子标签索引
      
      // 大盘指数数据
      marketIndex: [
        { name: "上证指数", code: "sh000001", value: "0.00", change: 0, type: "main" },
        { name: "深证成指", code: "sz399001", value: "0.00", change: 0, type: "main" },
        { name: "创业板指", code: "sz399006", value: "0.00", change: 0, type: "main" },
        { name: "科创50", code: "sh000688", value: "0.00", change: 0, type: "tech" },
        { name: "恒生指数", code: "hkHSI", value: "0.00", change: 0, type: "hk" }
      ],
      
      // 功能列表
      funcList: [
        { name: "期货", icon: qihuo },
        { name: "外汇", icon: waihui },
        { name: "沪深", icon: hushen },
        { name: "港股", icon: ganggu },
        { name: "美股", icon: meigu },
        { name: "基金", icon: jijin }
      ],
      
      // 自选股列表
      favoriteList: [],
      
      // 更新相关状态
      lastUpdateTime: null,
      updateInterval: 5000,  // 5秒更新一次
      isUpdating: false,
      isLoading: false,
      isRefreshing: false,
      upCount: 0,            // 上涨家数
      downCount: 0,          // 下跌家数
      flatCount: 0,          // 平盘家数
      selfTab: 0,            // 自选股标签：0-全部
      abnormalStocks: [],    // 异动股票列表
      abnormalChartUrl: "https://image.sinajs.cn/newchart/min/n/sz399001.gif", // 分时图URL
      marketTrendUrl: "https://image.sinajs.cn/newchart/min/n/sz399001.gif", // 大盘异动图URL
      userData: null,        // 用户数据
    }
  },

  /**
   * 生命周期：页面加载时
   * 初始化数据并启动自动更新
   */
  onLoad() {
    // 获取用户信息
    this.userData = getStorage(STORAGE_KEYS.TOKEN);
    this.loadMarketData()
  },

  /**
   * 生命周期：页面卸载时
   * 清理定时器
   */
  onUnload() {
    this.stopAutoUpdate()
  },

  onShow() {
    // 页面显示时重新加载数据
    this.userData = getStorage(STORAGE_KEYS.TOKEN);
    this.loadMarketData()
    this.startAutoUpdate()
  },

  onHide() {
    // 页面隐藏时停止更新
    this.stopAutoUpdate()
  },

  methods: {
    /**
     * 加载市场数据
     * 获取大盘指数和个股行情
     */
    async loadMarketData() {
      try {
        // 获取大盘指数数据
        await this.updateMarketIndex()
        
        // 获取异动股数据
        await this.loadAbnormalStocks()
        
        // 获取自选股数据
        if (this.currentMainTab === 1) {
          await this.loadFavoriteStocks()
        }
      } catch (error) {
        console.error('加载市场数据失败:', error)
        // 出错时不清空现有数据，保持页面显示
        uni.showToast({
          title: '数据刷新失败',
          icon: 'none'
        })
      }
    },

    /**
     * 更新大盘指数
     */
    async updateMarketIndex() {
      if (this.isUpdating) return
      
      try {
        this.isUpdating = true
        const codes = this.marketIndex.map(item => item.code)
        const res = await getTencentQuotes(codes)
        const data = res.split('\n').filter(Boolean)
        
        // 使用现有数据作为基础进行更新，而不是直接替换
        this.marketIndex = this.marketIndex.map((item, index) => {
          if (!data[index] || data[index].indexOf('"') === -1) return item
          const arr = data[index].split('"')[1].split('~')
          
          // 确保数据有效性
          const value = arr[3] ? Number(arr[3]).toFixed(2) : item.value
          const change = arr[32] ? Number(arr[32]).toFixed(2) : item.change
          
          // 如果数据无效，保持原值
          if (isNaN(value) || isNaN(change)) {
            return item
          }
          
          return {
            ...item,
            value,
            change,
            trend: change >= 0 ? 'up' : 'down'
          }
        })
        
        this.lastUpdateTime = Date.now()
      } catch (e) {
        console.error('更新指数数据失败:', e)
      } finally {
        this.isUpdating = false
      }
    },

    /**
     * 加载异动股数据
     */
    async loadAbnormalStocks() {
      try {
        // 这里可以调用实际的异动股API
        // 当前使用模拟数据
        this.abnormalStocks = [
          { name: "宁德时代", code: "sz300750", price: "358.00", change: 5.23 },
          { name: "比亚迪", code: "sz002594", price: "258.80", change: -3.15 },
          { name: "贵州茅台", code: "sh600519", price: "1789.00", change: 2.88 }
        ]
      } catch (error) {
        console.error('加载异动股数据失败:', error)
      }
    },

    /**
     * 加载自选股数据
     */
    async loadFavoriteStocks() {
      try {
        // 调用云函数获取自选股列表
        const res = await uniCloud.callFunction({
          name: 'stock-favorite',
          data: {
            action: 'list',
            token: this.userData.token,
            user_id: this.userData.userId
          }
        });
        
        const result = res.result;
        
        if (result.code === 200) {
          // 获取成功
          const favoriteStocks = result.data || [];
          
          // 将云端数据转换为本地展示格式
          this.favoriteList = favoriteStocks.map(item => ({
            _id: item._id,
            stock_code: item.stock_code,
            stock_name: item.stock_name,
            price: '--',
            change: '--',
            percent: '--',
            volume: 0,
            sort: item.sort || 0
          }));
          
          // 如果有股票，立即加载实时数据
          if (this.favoriteList.length > 0) {
            await this.loadStockData();
            // 启动自动更新
            this.startAutoUpdate();
          }
        } else if (result.code === 401) {
          // token过期，跳转到登录页
          uni.showToast({
            title: '登录已过期，请重新登录',
            icon: 'none'
          });
          
          setTimeout(() => {
            uni.navigateTo({
              url: '/pages/user/login'
            });
          }, 1500);
        } else {
          uni.showToast({
            title: result.message || '获取自选股失败',
            icon: 'none'
          });
        }
      } catch (error) {
        console.error('获取自选股列表错误:', error);
        uni.showToast({
          title: '网络错误，请稍后再试',
          icon: 'none'
        });
      } finally {
        this.isLoading = false;
        this.isRefreshing = false;
      }
    },
    
    /**
     * 加载股票实时数据
     */
    async loadStockData() {
      if (this.favoriteList.length === 0) {
        return;
      }
      
      try {
        const codes = this.favoriteList.map(item => {
          const code = item.stock_code;
          // 根据代码判断市场
          const marketPrefix = code.startsWith('6') ? 'sh' : 'sz';
          return marketPrefix + code;
        });
        
        const res = await getTencentQuotes(codes);
        
        // 解析并更新股票数据
        const data = res.split('\n').filter(Boolean);
        this.favoriteList = this.favoriteList.map((item, index) => {
          if (!data[index] || data[index].indexOf('"') === -1) return item;
          
          try {
            const arr = data[index].split('"')[1].split('~');
            const price = Number(arr[3]);
            const preClose = Number(arr[4]);
            const changeValue = price - preClose;
            const changePercent = (changeValue / preClose * 100).toFixed(2);
            
            return {
              ...item,
              price: formatPrice(price),
              change: formatChange(changeValue),
              percent: changePercent + '%',
              volume: arr[36] ? Number(arr[36]) : item.volume || 0,
              priceChange: Number(changePercent) // 用于判断涨跌颜色
            };
          } catch (e) {
            console.error('解析股票数据错误:', e);
            return item;
          }
        });
      } catch (error) {
        console.error('获取股票数据失败:', error);
      }
    },

    /**
     * 启动自动更新
     */
    startAutoUpdate() {
      // 清除可能存在的旧定时器
      this.stopAutoUpdate();
      
      // 启动新的定时器，每3秒更新一次
      this.updateTimer = setInterval(() => {
        if (this.currentMainTab === 1 && this.favoriteList.length > 0) {
          this.loadStockData();
        } else {
          this.loadMarketData();
        }
      }, 3000);
    },

    /**
     * 停止自动更新
     */
    stopAutoUpdate() {
      if (this.updateTimer) {
        clearInterval(this.updateTimer);
        this.updateTimer = null;
      }
    },

    /**
     * 处理股票点击
     * 跳转到股票详情页
     */
    onStockClick(item) {
      const code = item.stock_code || item.code;
      if (!code) return;
      
      uni.navigateTo({
        url: `/pages/stock-detail/stock-detail?code=${code}&name=${encodeURIComponent(item.stock_name || item.name)}`
      });
    },

    /**
     * 添加自选股
     * 跳转到搜索页面
     */
    onAddFavorite() {
      uni.navigateTo({
        url: '/pages/market/search'
      })
    },

    /**
     * 跳转到搜索页面
     */
    navigateToSearch() {
      uni.navigateTo({
        url: '/pages/market/search'
      })
    },

    /**
     * 处理下拉刷新
     */
    async onRefresh() {
      this.isRefreshing = true;
      if (this.currentMainTab === 1) {
        await this.loadFavoriteStocks();
      } else {
        await this.loadMarketData();
      }
      this.isRefreshing = false;
    },

    /**
     * 格式化成交量显示
     */
    formatVolume(volume) {
      if (volume >= 100000000) {
        return (volume / 100000000).toFixed(2) + '亿';
      }
      if (volume >= 10000) {
        return (volume / 10000).toFixed(2) + '万';
      }
      return volume;
    },

    /**
     * 获取价格显示样式
     */
    getPriceClass(change) {
      if (!change) return ''
      return Number(change) > 0 ? 'up' : Number(change) < 0 ? 'down' : ''
    },

    // 格式化工具方法
    formatPrice,
    formatChange
  }
}
</script>

<style lang="scss" scoped>
.container { 
  min-height: 100vh; 
  background: #f8f9fc;
}

.main-tabs {
  display: flex;
  background: #fff;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
  position: sticky;
  top: 0;
  z-index: 100;
}

.tab-item {
  flex: 1;
  text-align: center;
  padding: 30rpx 0;
  font-size: 32rpx;
  color: #666;
  position: relative;
  transition: all 0.3s;

  &.active {
    color: #3a7bd5;
  font-weight: bold;

    &::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
      width: 60rpx;
      height: 6rpx;
      background: #3a7bd5;
      border-radius: 3rpx;
    }
  }
}

.search-bar {
  padding: 20rpx;
  background: #fff;
}

.search-input {
  display: flex;
  align-items: center;
  background: #f5f7fa;
  padding: 16rpx 24rpx;
  border-radius: 40rpx;

.placeholder {
  font-size: 28rpx;
    color: #999;
  margin-left: 10rpx;
  }
}

.sub-tabs {
  white-space: nowrap;
  background: #fff;
  padding: 10rpx 10rpx 20rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.sub-tab-item {
  display: inline-block;
  padding: 12rpx 30rpx;
  font-size: 28rpx;
  color: #666;
  position: relative;
  transition: all 0.3s;

  &.active {
    color: #3a7bd5;
  font-weight: bold;
    background: rgba(58, 123, 213, 0.1);
    border-radius: 30rpx;
  }
}

.market-index {
  display: flex;
  flex-wrap: wrap;
  padding: 20rpx;
  background: #fff;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.03);
}

.index-item {
  width: 33.33%;
  text-align: center;
  padding: 20rpx 0;

  .name {
  font-size: 24rpx;
    color: #888;
    margin-bottom: 10rpx;
  display: block;
}

  .value {
    font-size: 36rpx;
  font-weight: bold;
  color: #333;
    margin-bottom: 10rpx;
  display: block;
}

  .change {
  font-size: 24rpx;
    display: inline-block;
    padding: 4rpx 16rpx;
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

.market-trend {
  background: #fff;
  padding: 30rpx;
  margin-bottom: 20rpx;
  border-radius: 20rpx;
  margin: 0 20rpx 20rpx;
  box-shadow: 0 2rpx 20rpx rgba(0, 0, 0, 0.05);
}

.trend-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 20rpx;
  display: flex;
  align-items: center;
  
  &::before {
    content: '';
    width: 8rpx;
    height: 32rpx;
    background: #3a7bd5;
    margin-right: 16rpx;
    border-radius: 4rpx;
  }
}

.trend-chart {
  width: 100%;
  background: #f8f9fc;
  border-radius: 16rpx;
  overflow: hidden;
}

.trend-img {
  width: 100%;
  height: 300rpx;
}

.hot-section {
  background: #fff;
  padding: 30rpx;
  margin: 0 20rpx 20rpx;
  border-radius: 20rpx;
  box-shadow: 0 2rpx 20rpx rgba(0, 0, 0, 0.05);
}

.hot-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 30rpx;
  display: flex;
  align-items: center;
  
  &::before {
    content: '';
    width: 8rpx;
    height: 32rpx;
    background: #ff4d4f;
    margin-right: 16rpx;
    border-radius: 4rpx;
  }
}

.hot-list {
  display: flex;
  flex-wrap: wrap;
}

.hot-item {
  width: 33.33%;
  padding: 20rpx;
  box-sizing: border-box;
  text-align: center;
  transition: transform 0.2s;
  
  &:active {
    transform: scale(0.95);
  }
}

.hot-label {
  font-size: 28rpx;
  color: #333;
  margin-bottom: 12rpx;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 500;
}

.hot-price {
  font-size: 34rpx;
  font-weight: bold;
  margin-bottom: 10rpx;
  
  &.up {
    color: #ff4d4f;
  }
  
  &.down {
    color: #52c41a;
  }
}

.hot-change {
  font-size: 24rpx;
  display: inline-block;
  padding: 4rpx 16rpx;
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

.self-navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 30rpx;
  background: #fff;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
}

.self-tab {
  font-size: 32rpx;
  color: #666;
  padding: 12rpx 24rpx;
  transition: all 0.3s;

  &.active {
    color: #3a7bd5;
  font-weight: bold;
  }
}

.self-icons {
  display: flex;
  gap: 30rpx;
}

.self-table {
  background: #fff;
  margin: 20rpx;
  border-radius: 20rpx;
  min-height: 200rpx;
  box-shadow: 0 2rpx 20rpx rgba(0, 0, 0, 0.05);
  overflow: hidden;
}

.self-table-header {
  display: flex;
  padding: 24rpx 20rpx;
  border-bottom: 1rpx solid #f0f0f0;
  background: #f8f9fc;
  
  text {
  flex: 1;
  font-size: 28rpx;
    color: #888;
  text-align: right;

    &:first-child {
  text-align: left;
    }
  }
}

.self-table-row {
  display: flex;
  padding: 30rpx 20rpx;
  border-bottom: 1rpx solid #f0f0f0;
  transition: background-color 0.2s;
  
  &:active {
    background-color: #f5f7fa;
}

  text {
  flex: 1;
  font-size: 28rpx;
  text-align: right;
}

  .name {
  text-align: left;
  color: #333;
    font-weight: 500;
  }
  
  .price, .change, .percent {
    &.up {
      color: #ff4d4f;
    }
    
    &.down {
      color: #52c41a;
    }
  }
}

.add-btn-bottom {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 120rpx;
  padding: 0 30rpx;
}

.add-btn-main-bottom {
  width: 100%;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  background: linear-gradient(90deg, #3a7bd5, #00d2ff);
  border-radius: 44rpx;
  color: #fff;
  font-size: 32rpx;
  font-weight: bold;
  box-shadow: 0 4rpx 20rpx rgba(58, 123, 213, 0.3);
  transition: all 0.3s;
  
  &:active {
    transform: translateY(2rpx);
    box-shadow: 0 2rpx 10rpx rgba(58, 123, 213, 0.2);
  }
}

.loading-state {
  padding: 50rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  font-size: 26rpx;
  
  text {
    margin-left: 16rpx;
  }
}

.empty-state {
  padding: 100rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  
  .empty-image {
    width: 240rpx;
    height: 240rpx;
    margin-bottom: 30rpx;
    opacity: 0.8;
  }
  
  .empty-text {
    font-size: 30rpx;
    color: #999;
    margin-bottom: 40rpx;
  }
  
  .add-btn {
    width: 320rpx;
    height: 88rpx;
    line-height: 88rpx;
    background: linear-gradient(90deg, #3a7bd5, #00d2ff);
    color: #fff;
    font-size: 30rpx;
    border-radius: 44rpx;
    box-shadow: 0 4rpx 20rpx rgba(58, 123, 213, 0.3);
    transition: all 0.3s;
    
    &:active {
      transform: translateY(2rpx);
      box-shadow: 0 2rpx 10rpx rgba(58, 123, 213, 0.2);
    }
  }
}
</style> 