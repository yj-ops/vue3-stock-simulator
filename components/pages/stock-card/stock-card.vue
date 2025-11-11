<template>
  <view class="stock-card" @click="handleClick">
    <view class="stock-info">
      <view class="stock-name">{{ stock.name }}</view>
      <view class="stock-code">{{ stock.code }}</view>
    </view>
    <view class="stock-price" :style="{ color: getStockColor(stock.change) }">
      <view class="current-price">{{ formatPrice(stock.price) }}</view>
      <view class="price-change">
        <text>{{ formatChange(stock.change) }}</text>
        <text class="change-percent">{{ formatChange(stock.changePercent) }}</text>
      </view>
    </view>
  </view>
</template>

<script>
import { formatPrice, formatChange, getStockColor } from '@/utils/common';

export default {
  name: 'StockCard',
  props: {
    stock: {
      type: Object,
      required: true
    }
  },
  methods: {
    formatPrice,
    formatChange,
    getStockColor,
    handleClick() {
      this.$emit('click', this.stock);
    }
  }
};
</script>

<style lang="scss" scoped>
.stock-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx;
  background-color: #fff;
  border-radius: 8rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);

  .stock-info {
    .stock-name {
      font-size: 32rpx;
      font-weight: bold;
      color: #333;
      margin-bottom: 8rpx;
    }

    .stock-code {
      font-size: 24rpx;
      color: #999;
    }
  }

  .stock-price {
    text-align: right;

    .current-price {
      font-size: 36rpx;
      font-weight: bold;
      margin-bottom: 8rpx;
    }

    .price-change {
      font-size: 24rpx;

      .change-percent {
        margin-left: 8rpx;
      }
    }
  }
}
</style> 