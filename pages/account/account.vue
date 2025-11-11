<template>
  <view class="container">
    <u-navbar title="账户信息" :is-back="true" @click-left="onBack"></u-navbar>
    <view class="account-info">
      <view class="item"><text>账户名：</text><text>{{ account.name }}</text></view>
      <view class="item"><text>资金余额：</text><text>{{ account.balance }}</text></view>
      <view class="item"><text>账户类型：</text><text>{{ account.type }}</text></view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      account: {
        name: '测试用户',
        balance: '123456.78',
        type: '普通账户'
      }
    }
  },
  methods: {
    onBack() {
      uni.navigateBack()
    }
  }
}
</script>

<style lang="scss" scoped>
.container { padding: 20rpx; }
.account-info { background: #fff; border-radius: 12rpx; padding: 30rpx; }
.item { display: flex; justify-content: space-between; margin-bottom: 16rpx; font-size: 28rpx; }
</style> 