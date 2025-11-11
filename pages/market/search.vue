<template>
  <view class="container">
    <!-- 顶部搜索框 -->
    <view class="search-header">
      <view class="search-box">
        <u-icon name="search" size="32" color="#999"></u-icon>
        <input 
          class="search-input" 
          v-model="searchKeyword" 
          placeholder="搜索股票名称/代码" 
          confirm-type="search"
          @confirm="searchStock"
        />
        <u-icon v-if="searchKeyword" name="close" size="28" color="#999" @click="clearSearch"></u-icon>
      </view>
      <text class="cancel-btn" @click="goBack">取消</text>
    </view>

    <!-- 搜索结果列表 -->
    <view class="search-result" v-if="searchResults.length > 0">
      <view 
        class="stock-item" 
        v-for="item in searchResults" 
        :key="item.code"
        @click="onStockClick(item)"
      >
        <view class="stock-info">
          <text class="stock-name">{{ item.name }}</text>
          <text class="stock-code">{{ item.code }}</text>
        </view>
        <view class="stock-price" :class="getPriceClass(item.change)">
          {{ item.price }}
        </view>
        <view class="stock-action">
          <button 
            class="add-btn" 
            :class="{'added': item.isFavorite}"
            @click.stop="toggleFavorite(item)"
          >
            {{ item.isFavorite ? '已添加' : '+ 自选' }}
          </button>
        </view>
      </view>
    </view>

    <!-- 热门搜索 -->
    <view class="hot-search" v-if="searchResults.length === 0 && !isLoading">
      <view class="section-title">热门搜索</view>
      <view class="hot-tags">
        <text 
          class="hot-tag" 
          v-for="(tag, index) in hotSearchTags" 
          :key="index"
          @click="quickSearch(tag)"
        >{{ tag }}</text>
      </view>
    </view>

    <!-- 搜索历史 -->
    <view class="search-history" v-if="searchHistory.length > 0 && searchResults.length === 0 && !isLoading">
      <view class="history-header">
        <text class="section-title">搜索历史</text>
        <u-icon name="trash" size="32" color="#999" @click="clearHistory"></u-icon>
      </view>
      <view class="history-list">
        <view 
          class="history-item" 
          v-for="(item, index) in searchHistory" 
          :key="index"
          @click="quickSearch(item)"
        >
          <u-icon name="clock" size="28" color="#999"></u-icon>
          <text class="history-text">{{ item }}</text>
        </view>
      </view>
    </view>

    <!-- 加载中提示 -->
    <view class="loading-state" v-if="isLoading">
      <u-loading></u-loading>
      <text>搜索中...</text>
    </view>

    <!-- 无结果提示 -->
    <view class="empty-state" v-if="hasSearched && searchResults.length === 0 && !isLoading">
      <image class="empty-image" src="/static/images/empty.png" mode="aspectFit"></image>
      <text class="empty-text">未找到相关股票</text>
    </view>
  </view>
</template>

<script>
import { getTencentQuotes, parseTencentQuote, searchStock } from '@/api/stock'
import { getStorage, STORAGE_KEYS, addFavoriteStock, getFavoriteStocks } from '@/utils/storage'

// 热门搜索标签
const HOT_SEARCH_TAGS = ['贵州茅台', '宁德时代', '比亚迪', '腾讯控股', '阿里巴巴', '中国平安'];

// 搜索历史本地存储键
const SEARCH_HISTORY_KEY = 'stock_search_history';

export default {
  data() {
    return {
      searchKeyword: '',
      searchResults: [],
      isLoading: false,
      hasSearched: false,
      hotSearchTags: HOT_SEARCH_TAGS,
      searchHistory: [],
      userData: null,
      favoriteStocks: []
    }
  },
  
  onLoad() {
    // 获取用户信息
    this.userData = getStorage(STORAGE_KEYS.TOKEN);
    
    // 加载搜索历史
    this.loadSearchHistory();
    
    // 加载自选股列表
    this.loadFavoriteStocks();
  },
  
  methods: {
    /**
     * 返回上一页
     */
    goBack() {
      uni.navigateBack();
    },
    
    /**
     * 清空搜索关键词
     */
    clearSearch() {
      this.searchKeyword = '';
      this.searchResults = [];
      this.hasSearched = false;
    },
    
    /**
     * 快速搜索（点击热门标签或历史记录）
     */
    quickSearch(keyword) {
      this.searchKeyword = keyword;
      this.searchStock();
    },
    
    /**
     * 搜索股票
     */
    async searchStock() {
      if (!this.searchKeyword.trim()) {
        uni.showToast({
          title: '请输入搜索关键词',
          icon: 'none'
        });
        return;
      }

      this.isLoading = true;
      this.hasSearched = true;

      try {
        const keyword = this.searchKeyword.trim();
        
        // 使用股票API中的搜索函数
        const results = await searchStock(keyword);
        
        // 添加自选状态
        this.searchResults = results.map(item => ({
          ...item,
          isFavorite: this.checkIsFavorite(item.code)
        }));

        // 保存搜索历史
        this.saveSearchHistory(keyword);
      } catch (error) {
        console.error('搜索失败:', error);
        uni.showToast({
          title: '搜索失败，请重试',
          icon: 'none'
        });
      } finally {
        this.isLoading = false;
      }
    },

    /**
     * 加载自选股列表
     */
    loadFavoriteStocks() {
      try {
        this.favoriteStocks = getFavoriteStocks();
      } catch (e) {
        console.error('加载自选股列表失败:', e);
        this.favoriteStocks = [];
      }
    },

    /**
     * 检查股票是否已添加到自选
     */
    checkIsFavorite(stockCode) {
      return this.favoriteStocks.some(item => item.code === stockCode);
    },
    
    /**
     * 加载搜索历史
     */
    loadSearchHistory() {
      try {
        const history = uni.getStorageSync(SEARCH_HISTORY_KEY);
        this.searchHistory = history ? JSON.parse(history) : [];
      } catch (e) {
        console.error('加载搜索历史失败:', e);
        this.searchHistory = [];
      }
    },
    
    /**
     * 保存搜索历史
     */
    saveSearchHistory(keyword) {
      try {
        let history = this.searchHistory;
        // 移除重复项
        history = history.filter(item => item !== keyword);
        // 添加到开头
        history.unshift(keyword);
        // 限制历史记录数量
        history = history.slice(0, 10);
        this.searchHistory = history;
        uni.setStorageSync(SEARCH_HISTORY_KEY, JSON.stringify(history));
      } catch (e) {
        console.error('保存搜索历史失败:', e);
      }
    },
    
    /**
     * 清空搜索历史
     */
    clearHistory() {
      try {
        uni.removeStorageSync(SEARCH_HISTORY_KEY);
        this.searchHistory = [];
      } catch (e) {
        console.error('清空搜索历史失败:', e);
      }
    },
    
    /**
     * 处理股票点击
     */
    onStockClick(item) {
      uni.navigateTo({
        url: `/pages/stock-detail/stock-detail?code=${item.code}&name=${encodeURIComponent(item.name)}`
      });
    },
    
    /**
     * 切换自选股状态
     */
    toggleFavorite(item) {
      if (!this.userData) {
        uni.showToast({
          title: '请先登录',
          icon: 'none'
        });
        
        setTimeout(() => {
          uni.navigateTo({
            url: '/pages/user/login'
          });
        }, 1500);
        return;
      }
      
      try {
        // 调用云函数添加/删除自选股
        uniCloud.callFunction({
          name: 'stock-favorite',
          data: {
            action: item.isFavorite ? 'remove' : 'add',
            token: this.userData.token,
            user_id: this.userData.userId,
            stock_code: item.code,
            stock_name: item.name
          }
        }).then(res => {
          if (res.result && res.result.code === 200) {
            // 更新本地状态
            item.isFavorite = !item.isFavorite;
            
            // 更新本地存储
            if (item.isFavorite) {
              addFavoriteStock({
                code: item.code,
                name: item.name,
                price: item.price,
                change: item.change
              });
              
              uni.showToast({
                title: '已添加自选',
                icon: 'success'
              });
            } else {
              // 从本地存储中移除
              const favorites = this.favoriteStocks.filter(stock => stock.code !== item.code);
              uni.setStorageSync('favorites', favorites);
              this.favoriteStocks = favorites;
              
              uni.showToast({
                title: '已取消自选',
                icon: 'none'
              });
            }
          } else {
            uni.showToast({
              title: res.result?.msg || '操作失败',
              icon: 'none'
            });
          }
        }).catch(err => {
          console.error('自选股操作失败:', err);
          uni.showToast({
            title: '操作失败，请重试',
            icon: 'none'
          });
        });
      } catch (e) {
        console.error('自选股操作异常:', e);
        uni.showToast({
          title: '操作异常，请重试',
          icon: 'none'
        });
      }
    },
    
    /**
     * 获取价格显示样式
     */
    getPriceClass(change) {
      if (!change) return '';
      return Number(change) > 0 ? 'up' : Number(change) < 0 ? 'down' : '';
    }
  }
}
</script>

<style lang="scss" scoped>
.container {
  min-height: 100vh;
  background: #f5f6fa;
}

.search-header {
  display: flex;
  align-items: center;
  padding: 20rpx;
  background: #fff;
  border-bottom: 1rpx solid #eee;
}

.search-box {
  flex: 1;
  display: flex;
  align-items: center;
  background: #f5f6fa;
  border-radius: 32rpx;
  padding: 12rpx 24rpx;
  margin-right: 20rpx;
}

.search-input {
  flex: 1;
  height: 64rpx;
  font-size: 28rpx;
  margin: 0 20rpx;
}

.cancel-btn {
  font-size: 28rpx;
  color: #666;
}

.search-result {
  background: #fff;
}

.stock-item {
  display: flex;
  align-items: center;
  padding: 24rpx;
  border-bottom: 1rpx solid #eee;
}

.stock-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.stock-name {
  font-size: 32rpx;
  color: #333;
  font-weight: 500;
}

.stock-code {
  font-size: 24rpx;
  color: #999;
}

.stock-price {
  font-size: 32rpx;
  font-weight: bold;
  margin-right: 32rpx;
}

.stock-action {
  .add-btn {
    font-size: 24rpx;
    color: #fff;
    background: #ff4757;
    border-radius: 32rpx;
    padding: 8rpx 24rpx;
    border: none;

    &.added {
      background: #999;
    }
  }
}

.hot-search {
  margin: 20rpx;
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 24rpx;
}

.hot-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}

.hot-tag {
  font-size: 28rpx;
  color: #666;
  background: #f5f6fa;
  padding: 12rpx 24rpx;
  border-radius: 32rpx;
}

.search-history {
  margin: 20rpx;
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.history-text {
  font-size: 28rpx;
  color: #666;
}

.loading-state {
  padding: 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20rpx;
}

.empty-state {
  padding: 80rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20rpx;
}

.empty-image {
  width: 200rpx;
  height: 200rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #999;
}

.up {
  color: #ff4757;
}

.down {
  color: #2ed573;
}
</style>