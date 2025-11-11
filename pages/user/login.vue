<template>
  <view class="container">
    <view class="background-decoration"></view>
    
    <view class="logo-area">
      <image class="logo" src="/static/股票.png" mode="aspectFit"></image>
      <text class="app-name">股票通</text>
      <text class="app-slogan">实时行情，尽在掌握</text>
    </view>
    
    <view class="form-area">
      <view class="form-item">
        <view class="input-wrapper">
          <u-icon name="account" size="40" color="#1890ff"></u-icon>
          <input 
            class="form-input" 
            v-model="form.username" 
            placeholder="请输入用户名" 
            placeholder-class="placeholder"
          />
        </view>
      </view>
      
      <view class="form-item">
        <view class="input-wrapper">
          <u-icon name="lock" size="40" color="#1890ff"></u-icon>
          <input 
            class="form-input" 
            v-model="form.password" 
            type="password" 
            placeholder="请输入密码" 
            placeholder-class="placeholder"
          />
        </view>
      </view>
      
      <view class="form-tips">
        <text class="forgot-password" @click="forgotPassword">忘记密码?</text>
      </view>
      
      <button class="submit-btn" @click="handleLogin" :disabled="isLoading">
        {{ isLoading ? '登录中...' : '登录' }}
      </button>
      
      <view class="register-link">
        <text>还没有账号? </text>
        <text class="link" @click="goToRegister">立即注册</text>
      </view>
    </view>
  </view>
</template>

<script>
import { setStorage, STORAGE_KEYS } from '@/utils/storage';

export default {
  data() {
    return {
      form: {
        username: '',
        password: ''
      },
      isLoading: false
    };
  },
  methods: {
    /**
     * 处理登录
     */
    async handleLogin() {
      // 表单验证
      if (!this.form.username || !this.form.password) {
        uni.showToast({
          title: '请输入用户名和密码',
          icon: 'none'
        });
        return;
      }
      
      this.isLoading = true;
      
      try {
        // 调用云函数登录
        const res = await uniCloud.callFunction({
          name: 'user-login',
          data: {
            action: 'login',
            username: this.form.username,
            password: this.form.password
          }
        });
        
        const result = res.result;
        
        if (result.code === 200) {
          // 登录成功，保存用户信息
          const userData = {
            userId: result.data.userId,
            username: result.data.username,
            token: result.data.token,
            tokenExpired: result.data.tokenExpired
          };
          
          // 保存到本地存储
          setStorage(STORAGE_KEYS.TOKEN, userData);
          
          uni.showToast({
            title: '登录成功',
            icon: 'success'
          });
          
          // 延迟跳转到首页
          setTimeout(() => {
            uni.switchTab({
              url: '/pages/index/index'
            });
          }, 1500);
        } else {
          uni.showToast({
            title: result.message || '登录失败',
            icon: 'none'
          });
        }
      } catch (error) {
        console.error('登录错误:', error);
        uni.showToast({
          title: '网络错误，请稍后再试',
          icon: 'none'
        });
      } finally {
        this.isLoading = false;
      }
    },
    
    /**
     * 跳转到注册页面
     */
    goToRegister() {
      uni.navigateTo({
        url: '/pages/user/register'
      });
    },
    
    /**
     * 忘记密码处理
     */
    forgotPassword() {
      uni.showToast({
        title: '请联系管理员重置密码',
        icon: 'none'
      });
    }
  }
}
</script>

<style lang="scss" scoped>
.container {
  min-height: 100vh;
  padding: 40rpx;
  background: linear-gradient(135deg, #f6f9fc, #ffffff);
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  overflow: hidden;
}

.background-decoration {
  position: absolute;
  top: -300rpx;
  right: -300rpx;
  width: 800rpx;
  height: 800rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(58, 123, 213, 0.1), rgba(0, 210, 255, 0.05));
  z-index: 1;
  
  &::after {
    content: '';
    position: absolute;
    bottom: -200rpx;
    left: -500rpx;
    width: 600rpx;
    height: 600rpx;
    border-radius: 50%;
    background: linear-gradient(135deg, rgba(58, 123, 213, 0.08), rgba(0, 210, 255, 0.04));
  }
}

.logo-area {
  margin: 120rpx 0 100rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 2;
  
  .logo {
    width: 200rpx;
    height: 200rpx;
    margin-bottom: 40rpx;
    filter: drop-shadow(0 10rpx 20rpx rgba(58, 123, 213, 0.3));
    animation: float 3s ease-in-out infinite;
  }
  
  @keyframes float {
    0% { transform: translateY(0px); }
    50% { transform: translateY(-10px); }
    100% { transform: translateY(0px); }
  }
  
  .app-name {
    font-size: 52rpx;
    font-weight: bold;
    background: linear-gradient(90deg, #3a7bd5, #00d2ff);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    margin-bottom: 16rpx;
    letter-spacing: 4rpx;
  }
  
  .app-slogan {
    font-size: 28rpx;
    color: #888;
    letter-spacing: 2rpx;
  }
}

.form-area {
  width: 100%;
  max-width: 600rpx;
  z-index: 2;
  
  .form-item {
    margin-bottom: 40rpx;
    
    .input-wrapper {
      display: flex;
      align-items: center;
      background-color: rgba(255, 255, 255, 0.8);
      border-radius: 50rpx;
      padding: 0 30rpx;
      height: 100rpx;
      box-shadow: 0 8rpx 30rpx rgba(0, 0, 0, 0.05);
      transition: all 0.3s;
      border: 1px solid rgba(58, 123, 213, 0.1);
      
      &:focus-within {
        box-shadow: 0 8rpx 30rpx rgba(58, 123, 213, 0.15);
        border: 1px solid rgba(58, 123, 213, 0.3);
        transform: translateY(-2rpx);
      }
      
      .form-input {
        flex: 1;
        height: 100rpx;
        font-size: 30rpx;
        padding: 0 20rpx;
        color: #333;
      }
      
      .placeholder {
        color: #aaa;
      }
    }
  }
  
  .form-tips {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 60rpx;
    
    .forgot-password {
      font-size: 26rpx;
      color: #888;
      padding: 10rpx;
      transition: color 0.3s;
      
      &:active {
        color: #3a7bd5;
      }
    }
  }
  
  .submit-btn {
    width: 100%;
    height: 100rpx;
    line-height: 100rpx;
    background: linear-gradient(90deg, #3a7bd5, #00d2ff);
    color: #fff;
    font-size: 32rpx;
    font-weight: bold;
    border-radius: 50rpx;
    margin-bottom: 50rpx;
    box-shadow: 0 10rpx 30rpx rgba(58, 123, 213, 0.3);
    letter-spacing: 4rpx;
    position: relative;
    overflow: hidden;
    transition: all 0.3s;
    
    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: -100%;
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
      transition: all 0.6s;
    }
    
    &:active {
      transform: scale(0.98);
      box-shadow: 0 5rpx 15rpx rgba(58, 123, 213, 0.2);
      
      &::before {
        left: 100%;
      }
    }
    
    &[disabled] {
      background: linear-gradient(90deg, #ccc, #ddd);
      box-shadow: none;
    }
  }
  
  .register-link {
    text-align: center;
    font-size: 28rpx;
    color: #888;
    margin-top: 30rpx;
    
    .link {
      color: #3a7bd5;
      font-weight: 500;
      transition: color 0.3s;
      
      &:active {
        color: #00d2ff;
      }
    }
  }
}
</style> 