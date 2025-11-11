<template>
	<view class="container">
		<!-- 状态栏 -->
		<view class="status-bar">
			<text class="market-status">交易中</text>
			<text class="time">{{ currentTime }}</text>
		</view>
	<!-- 搜索栏 -->
		<view class="search-bar" @click="navigateToSearch">
				<view class="search-input-wrap">
					<image src="@/static/images/sousuo.png" class="search-icon" />
				<text class="search-placeholder">搜索股票/资讯/代码</text>
				</view>
				<view class="notification-icon">
					<image src="@/static/images/shezhi.png" class="icon" />
					<view class="badge" v-if="hasNotification"></view>
				</view>
			</view>		
			<!-- 功能区 -->
			<view class="func-grid">
				<view class="func-item" v-for="(item, idx) in funcList" :key="idx" @click="onFuncClick(item)">
					<view class="func-icon-wrap">
						<image :src="item.icon" class="func-icon" />
					</view>
					<text class="func-text">{{ item.name }}</text>
				</view>
			</view>
			
		<!-- 市场指数区块 -->
		<view class="market-box">
			<scroll-view scroll-x class="market-scroll" show-scrollbar="false">
				<view class="market-list">
					<view class="market-item" v-for="(item, index) in marketIndex" :key="index" @click="goToMarketDetail(item)">
						<text class="market-name">{{ item.name }}</text>
						<text class="market-value" :class="getPriceClass(item.change)">{{ item.value }}</text>
						<view class="market-change-wrap">
							<text class="market-change" :class="getPriceClass(item.change)">
								{{ item.change >= 0 ? '+' : ''}}{{ item.change }}%
							</text>
							<view class="trend-arrow" :class="getPriceClass(item.change)"></view>
						</view>
					</view>
				</view>
			</scroll-view>
		</view>

		

		<!-- 热门板块 -->
		<view class="section-card hot-sectors">
			<view class="section-header">
				<text class="title">热门板块</text>
				<text class="more" @click="goToSectors">更多</text>
			</view>
			<view class="sector-list">
				<view class="sector-item" v-for="(sector, index) in hotSectors" :key="index" @click="goToSectorDetail(sector)">
					<view class="sector-info">
						<text class="sector-name">{{ sector.name }}</text>
						<text class="sector-desc">{{ sector.desc }}</text>
					</view>
					<view class="sector-data">
						<text class="sector-change" :class="getPriceClass(sector.change)">{{ sector.change }}%</text>
						<text class="sector-volume">成交额: {{ sector.volume }}亿</text>
					</view>
				</view>
			</view>
		</view>

		<!-- Tab切换区块 -->
		<view class="tab-section">
			<scroll-view scroll-x class="tab-scroll" show-scrollbar="false">
				<view class="tab-bar">
					<view v-for="(tab, idx) in tabList" :key="idx" 
						:class="['tab-item', currentTab===idx?'active':'']" 
						@click="onTabChange(idx)">
						{{ tab }}
					</view>
				</view>
			</scroll-view>
		</view>

		<!-- 市场资讯 -->
		<view class="news-section">
			<view class="news-box">
				<view v-for="(item, index) in newsList" :key="index" @click="onNewsClick(item)">
					<view class="news-item">
						<view class="news-content">
							<view class="news-header">
								<text class="news-tag" v-if="item.tag">{{ item.tag }}</text>
								<text class="news-title">{{ item.title }}</text>
							</view>
							<text class="news-summary" v-if="item.summary">{{ item.summary }}</text>
							<view class="news-meta">
								<text class="news-source">{{ item.source }}</text>
								<text class="news-time">{{ item.time }}</text>
								<text class="news-views" v-if="item.views">{{ item.views }}阅读</text>
							</view>
						</view>
						<image v-if="item.img" :src="item.img" class="news-img" mode="aspectFill" />
					</view>
					<view class="news-divider" v-if="index < newsList.length-1"></view>
				</view>
			</view>
			<view class="loading-more" v-if="isLoading">
				<text>加载中...</text>
			</view>
		</view>

		
	</view>
</template>

<script>
import { getStockColor, formatPrice, formatChange } from '@/utils/common'
import { getTencentQuotes } from '@/api/stock'
import shouye from '@/static/images/shouye.png'
import zixun from '@/static/images/zixun.png'
import zixaun from '@/static/images/zixaun.png'
import hangqing from '@/static/images/hangqing.png'
import jiaoyi from '@/static/images/jiaoyi.png'
import wode from '@/static/images/wode.png'
import qihuo from '@/static/images/qihuo.png'
import waihui from '@/static/images/waihui.png'
import hushen from '@/static/images/hushen.png'
import gengduo from '@/static/images/gengduo.png'
import banner1 from '@/static/images/banner1.png'
import banner2 from '@/static/images/banner2.png'
import banner3 from '@/static/images/banner3.png'
import news1 from '@/static/images/default/1.jpg'
import news2 from '@/static/images/default/2.jpg'
import news3 from '@/static/images/default/3.jpg'
import news4 from '@/static/images/default/4.jpg'
import news5 from '@/static/images/default/5.jpg'
import news6 from '@/static/images/default/6.jpg'
import news7 from '@/static/images/default/7.jpg'
import news8 from '@/static/images/default/8.jpg'

export default {
	data() {
		return {
			currentTime: '',
			hasNotification: true,
			isLoading: false,
			searchText: '',
			funcList: [
				{ name: '自选股', icon: zixun, path: '/pages/favorite/favorite' },
				{ name: '新股申购', icon: zixaun, path: '/pages/ipo/ipo' },
				{ name: '行情中心', icon: hangqing, path: '/pages/market/market' },
				{ name: '基金理财', icon: jiaoyi, path: '/pages/fund/fund' },
				{ name: '期货', icon: qihuo, path: '/pages/futures/futures' },
				{ name: '港股通', icon: hushen, path: '/pages/hk/hk' },
				{ name: '创业板', icon: waihui, path: '/pages/gem/gem' },
				{ name: '更多', icon: gengduo, path: '/pages/more/more' },
			],
			tabList: ['推荐', '7X24', '要闻', '公告', '研报', '新股', '基金', '港股'],
			currentTab: 0,
			marketIndex: [
				{ name: '上证指数', code: 'sh000001', value: '0.00', change: '0.00', type: 'main' },
				{ name: '深证成指', code: 'sz399001', value: '0.00', change: '0.00', type: 'main' },
				{ name: '创业板指', code: 'sz399006', value: '0.00', change: '0.00', type: 'main' },
				{ name: '科创50', code: 'sh000688', value: '0.00', change: '0.00', type: 'main' },
				{ name: '恒生指数', code: 'hkHSI', value: '0.00', change: '0.00', type: 'main' }
			],
			hotStockCodes: ['sh600519','sh601318','sh600036','sz000001','sz000858'],
			hotStockList: [],
			newsList: [],
			headline: '欢迎使用智能股票App，数据实时更新，资讯丰富！',
			navList: [
				{ name: '自选股', icon: 'star', path: '/pages/favorite/favorite' },
				{ name: '行情', icon: 'chart', path: '/pages/market/market' },
				{ name: '交易', icon: 'shopping-cart', path: '/pages/trade/trade' },
				{ name: '资讯', icon: 'file-text', path: '/pages/news/news' }
			],
			updateTimer: null,
			marketTimer: null,
			autoBannerTimer: null,
			bannerTouchStartX: 0,
			bannerTouchEndX: 0,
			bannerNewsList: [],
			hotSectors: [
				{ 
					name: '新能源', 
					desc: '光伏、风电领涨',
					change: '+2.8',
					volume: '386.5'
				},
				{ 
					name: '半导体', 
					desc: '芯片概念活跃',
					change: '+1.6',
					volume: '245.2'
				},
				{ 
					name: '人工智能', 
					desc: '科技龙头领涨',
					change: '+3.2',
					volume: '421.8'
				},
				{ 
					name: '医药生物', 
					desc: '创新药放量',
					change: '-0.8',
					volume: '156.3'
				}
			],
		}
	},
	onLoad() {
		this.updateTime()
		this.loadData()
		this.startAutoUpdate()
		this.loadNews()
		// 启动定时器更新时间
		setInterval(() => {
			this.updateTime()
		}, 1000)
	},
	onUnload() {
		if (this.updateTimer) clearInterval(this.updateTimer)
		if (this.marketTimer) clearInterval(this.marketTimer)
		if (this.autoBannerTimer) clearInterval(this.autoBannerTimer)
	},
	methods: {
		updateTime() {
			const now = new Date()
			const hours = now.getHours().toString().padStart(2, '0')
			const minutes = now.getMinutes().toString().padStart(2, '0')
			const seconds = now.getSeconds().toString().padStart(2, '0')
			this.currentTime = `${hours}:${minutes}:${seconds}`
		},
		getPriceClass(change) {
			if (!change) return ''
			const num = Number(change)
			return num > 0 ? 'up' : num < 0 ? 'down' : ''
		},
		formatPrice,
		formatChange,
		onTabChange(idx) {
			this.currentTab = idx
		},
		onNavClick(item) {
			uni.navigateTo({ url: item.path })
		},
		onNewsClick(item) {
			this.goNewsDetail(item)
		},
		startAutoUpdate() {
			if (this.updateTimer) clearInterval(this.updateTimer)
			this.updateTimer = setInterval(() => {
				this.updateMarketIndex()
			}, 3000)
		},
		async loadData() {
			try {
				await Promise.all([
					this.updateMarketIndex(),
					this.updateHotStocks()
				])
			} catch (e) {
				console.error('加载数据失败:', e)
			}
		},
		async updateMarketIndex() {
			try {
				const codes = this.marketIndex.map(item => item.code)
				const res = await getTencentQuotes(codes)
				if (!res) return
				
				const data = res.split('\n').filter(Boolean)
				if (!data || !data.length) return
				
				this.marketIndex = this.marketIndex.map((item, index) => {
					if (!data[index]) return item
					const stockData = data[index].split('"')
					if (stockData.length < 2) return item
					
					const arr = stockData[1].split('~')
					if (arr.length < 33) return item
					
					return {
						...item,
						name: item.name,
						code: item.code,
						value: arr[3] ? Number(arr[3]).toFixed(2) : '0.00',
						change: arr[32] ? Number(arr[32]).toFixed(2) : '0.00',
						changeValue: arr[31] ? Number(arr[31]).toFixed(2) : '0.00'
					}
				})

			
			} catch (e) {
				
			}
		},
		async updateHotStocks() {
			try {
				const res = await getTencentQuotes(this.hotStockCodes)
				const data = res.split('\n').filter(Boolean)
				this.hotStockList = data.map((item, idx) => {
					const arr = item.split('"')[1].split('~')
					return {
						name: arr[1],
						code: this.hotStockCodes[idx],
						price: arr[3],
						change: (Number(arr[32])).toFixed(2)
					}
				})
			} catch (e) {
				uni.showToast({ title: '更新热门股票失败', icon: 'none' })
			}
		},
		getMockNews() {
			return [
				{ id: 1, title: 'A股三大指数集体收涨', summary: '今日A股市场表现强劲，三大指数集体收涨。', img: news1, time: '2024-01-20 10:30' },
				{ id: 2, title: '央行持续释放流动性', summary: '央行今日继续开展逆回购操作，释放流动性。', img: news2, time: '2024-01-20 09:45' },
				{ id: 3, title: '国家统计局：2023年GDP增长5.2%', summary: '经济持续恢复向好，A股市场信心增强。', img: news3, time: '2024-01-19 15:00' },
				{ id: 4, title: '美股三大指数集体收涨', summary: '科技股领涨，市场信心回暖。', img: news4, time: '2024-01-19 08:45' },
				{ id: 5, title: '港股早盘高开', summary: '恒生指数涨幅扩大，金融板块表现强劲。', img: news5, time: '2024-01-19 08:10' },
				{ id: 6, title: '人民币汇率波动加大', summary: '外汇市场波动，投资者需关注风险。', img: news6, time: '2024-01-18 14:20' },
				{ id: 7, title: '黄金价格再创新高', summary: '避险情绪升温，黄金价格持续上涨。', img: news7, time: '2024-01-18 10:00' },
				{ id: 8, title: '原油市场供需博弈', summary: '国际油价震荡，供需关系复杂。', img: news8, time: '2024-01-17 16:30' }
			]
		},
		async loadNews() {
			try {
				const res = await uni.request({
					url: 'https://api.qqsuu.cn/api/dm-getnews?type=caijing',
					method: 'GET'
				})
				let newsArr = []
				if (res.data && res.data.data && Array.isArray(res.data.data)) {
					newsArr = res.data.data.filter(item => item.pic_url || item.img)
					if (newsArr.length < 8) {
						newsArr = res.data.data.slice(0, 8)
					} else {
						newsArr = newsArr.slice(0, 8)
					}
					this.newsList = newsArr.map((item, idx) => ({
						id: item.id || idx,
						title: item.title,
						summary: item.intro || item.digest || '',
						img: item.pic_url || item.img || '',
						time: item.time || item.pubDate || '',
						source: item.source || '腾讯财经',
						content: item.content || item.desc || item.title
					}))
				} else {
					this.newsList = this.getMockNews()
				}
			} catch (e) {
				this.newsList = this.getMockNews()
			}
		},
		startAutoBanner() {
			this.autoBannerTimer = setInterval(() => {
				this.currentBanner = (this.currentBanner + 1) % this.bannerList.length
				this.currentBannerId = 'banner' + this.currentBanner
			}, 3000)
		},
		jumpBanner(idx) {
			this.currentBanner = idx
			this.currentBannerId = 'banner' + idx
		},
		onBannerScroll(e) {
			// 可选：可根据scrollLeft判断当前banner
		},
		onBannerTouchEnd(e) {
			// 可选：可根据滑动距离判断是否切换banner
		},
		onSearch() {
			if (!this.searchText) {
				uni.showToast({ title: '请输入关键词', icon: 'none' })
				return
			}
			uni.showToast({ title: '搜索：' + this.searchText, icon: 'none' })
		},
		goNewsDetail(item) {
			uni.navigateTo({
				url: `/pages/news-detail/news-detail?id=${item.id}&title=${encodeURIComponent(item.title)}&img=${encodeURIComponent(item.img||'')}&summary=${encodeURIComponent(item.summary||'')}&time=${encodeURIComponent(item.time||'')}&content=${encodeURIComponent(item.content||'')}`
			})
		},
		onBannerChange(e) {
			this.currentBanner = e.detail.current
			this.currentBannerId = 'banner' + this.currentBanner
		},
		onFuncClick(item) {
			if (item.path) {
				uni.navigateTo({ url: item.path })
			}
		},
		goToMarketDetail(item) {
			uni.navigateTo({
				url: `/pages/market-detail/market-detail?code=${item.code}&name=${item.name}`
			})
		},
		goToSectors() {
			uni.navigateTo({ url: '/pages/sectors/sectors' })
		},
		goToSectorDetail(sector) {
			uni.navigateTo({
				url: `/pages/sector-detail/sector-detail?name=${sector.name}`
			})
		},
		navigateToSearch() {
		  uni.navigateTo({
		    url: '/pages/market/search'
		  })
		}
	}
}
</script>

<style lang="scss" scoped>
.container {
	min-height: 100vh;
	background: #f5f6fa;
	padding-bottom: 120rpx;
}

.status-bar {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 20rpx 30rpx;
	background: linear-gradient(135deg, #3a7bd5, #00d2ff);
	font-size: 24rpx;
	color: #fff;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);

	.market-status {
		color: #fff;
		font-weight: 500;
		
		&::before {
			content: "";
			display: inline-block;
			width: 12rpx;
			height: 12rpx;
			background: #fff;
			border-radius: 50%;
			margin-right: 8rpx;
			box-shadow: 0 0 8rpx rgba(255, 255, 255, 0.8);
		}
	}
}

.search-bar {
	display: flex;
	align-items: center;
	padding: 20rpx 30rpx;
	background: #fff;
	border-bottom: 1px solid #f0f0f0;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);

	.search-input-wrap {
		flex: 1;
		display: flex;
		align-items: center;
		background: #f5f6fa;
		border-radius: 32rpx;
		padding: 16rpx 24rpx;
		margin-right: 20rpx;
		transition: all 0.3s;
		
		&:active {
			background: #e9ecef;
		}
	}

	.search-icon {
		width: 32rpx;
		height: 32rpx;
		margin-right: 12rpx;
	}

	.search-input {
		flex: 1;
		font-size: 28rpx;
		color: #333;
	}

	.notification-icon {
		position: relative;
		
		.icon {
			width: 48rpx;
			height: 48rpx;
		}

		.badge {
			position: absolute;
			top: -6rpx;
			right: -6rpx;
			width: 16rpx;
			height: 16rpx;
			background: #ff4757;
			border-radius: 50%;
			box-shadow: 0 0 6rpx rgba(255, 71, 87, 0.5);
		}
	}
}

.market-box {
	background: #fff;
	padding: 20rpx 0;
	margin-bottom: 20rpx;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.market-scroll {
	white-space: nowrap;
}

.market-list {
	display: inline-flex;
	padding: 0 20rpx;
}

.market-item {
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	padding: 0 30rpx;
	border-right: 1px solid #f0f0f0;

	&:last-child {
		border-right: none;
	}
}

.market-name {
	font-size: 24rpx;
	color: #666;
	margin-bottom: 8rpx;
}

.market-value {
	font-size: 32rpx;
	font-weight: bold;
	margin-bottom: 4rpx;
}

.market-change-wrap {
	display: flex;
	align-items: center;
	gap: 4rpx;
}

.market-change {
	font-size: 24rpx;
}

.trend-arrow {
	width: 0;
	height: 0;
	border-left: 6rpx solid transparent;
	border-right: 6rpx solid transparent;

	&.up {
		border-bottom: 8rpx solid #ff4757;
	}

	&.down {
		border-top: 8rpx solid #2ed573;
	}
}

.func-grid {
	display: grid;
	grid-template-columns: repeat(4, 1fr);
	gap: 20rpx;
	background: #fff;
	padding: 30rpx 20rpx;
	margin-bottom: 20rpx;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.func-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 12rpx;
	transition: transform 0.2s;
	
	&:active {
		transform: scale(0.95);
	}
}

.func-icon-wrap {
	width: 80rpx;
	height: 80rpx;
	background: linear-gradient(135deg, #f8f9fa, #e9ecef);
	border-radius: 20rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	box-shadow: 0 4rpx 10rpx rgba(0, 0, 0, 0.05);
}

.func-icon {
	width: 40rpx;
	height: 40rpx;
}

.func-text {
	font-size: 24rpx;
	color: #333;
}

.section-card {
	background: #fff;
	border-radius: 16rpx;
	margin: 0 20rpx 20rpx;
	padding: 20rpx;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.section-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 20rpx;

	.title {
		font-size: 32rpx;
		font-weight: bold;
		color: #333;
		position: relative;
		padding-left: 20rpx;
		
		&::before {
			content: '';
			position: absolute;
			left: 0;
			top: 50%;
			transform: translateY(-50%);
			width: 6rpx;
			height: 28rpx;
			background: linear-gradient(to bottom, #3a7bd5, #00d2ff);
			border-radius: 3rpx;
		}
	}

	.more {
		font-size: 24rpx;
		color: #666;
		transition: color 0.2s;
		
		&:active {
			color: #3a7bd5;
		}
	}
}

.sector-list {
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	gap: 20rpx;
}

.sector-item {
	background: #f8f9fc;
	border-radius: 12rpx;
	padding: 16rpx;
	display: flex;
	flex-direction: column;
	gap: 12rpx;
	transition: transform 0.2s, box-shadow 0.2s;
	
	&:active {
		transform: translateY(2rpx);
		box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.05);
	}
}

.sector-info {
	display: flex;
	flex-direction: column;
	gap: 4rpx;
}

.sector-name {
	font-size: 28rpx;
	color: #333;
	font-weight: 500;
}

.sector-desc {
	font-size: 22rpx;
	color: #666;
}

.sector-data {
	display: flex;
	justify-content: space-between;
	align-items: center;
}

.sector-change {
	font-size: 24rpx;
	font-weight: bold;
}

.sector-volume {
	font-size: 22rpx;
	color: #666;
}

.tab-section {
	background: #fff;
	margin-bottom: 20rpx;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.tab-scroll {
	white-space: nowrap;
}

.tab-bar {
	display: inline-flex;
	padding: 0 20rpx;
}

.tab-item {
	padding: 20rpx 30rpx;
	font-size: 28rpx;
	color: #666;
	position: relative;
	transition: color 0.3s;

	&.active {
		color: #3a7bd5;
		font-weight: bold;

		&::after {
			content: "";
			position: absolute;
			bottom: 0;
			left: 50%;
			transform: translateX(-50%);
			width: 40rpx;
			height: 4rpx;
			background: linear-gradient(90deg, #3a7bd5, #00d2ff);
			border-radius: 2rpx;
		}
	}
}

.news-section {
	background: #fff;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.news-box {
	padding: 0 20rpx;
}

.news-item {
	display: flex;
	padding: 20rpx 0;
	gap: 20rpx;
	transition: background-color 0.2s;
	
	&:active {
		background-color: #f9f9f9;
	}
}

.news-content {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 12rpx;
}

.news-header {
	display: flex;
	align-items: center;
	gap: 12rpx;
}

.news-tag {
	font-size: 20rpx;
	color: #ff4757;
	background: rgba(255, 71, 87, 0.1);
	padding: 4rpx 12rpx;
	border-radius: 4rpx;
}

.news-title {
	flex: 1;
	font-size: 28rpx;
	color: #333;
	font-weight: 500;
	line-height: 1.4;
}

.news-summary {
	font-size: 24rpx;
	color: #666;
	line-height: 1.4;
}

.news-meta {
	display: flex;
	align-items: center;
	gap: 16rpx;
	font-size: 22rpx;
	color: #999;
}

.news-img {
	width: 200rpx;
	height: 140rpx;
	border-radius: 8rpx;
	box-shadow: 0 4rpx 8rpx rgba(0, 0, 0, 0.1);
}

.news-divider {
	height: 1px;
	background: #f0f0f0;
}

.loading-more {
	text-align: center;
	padding: 30rpx;
	color: #999;
	font-size: 24rpx;
}

.tab-bar-bottom {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	height: 100rpx;
	background: #fff;
	border-top: 1px solid #f0f0f0;
	display: flex;
	justify-content: space-around;
	align-items: center;
	padding-bottom: env(safe-area-inset-bottom);
	box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
}

.tab-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 4rpx;
}

.tab-icon {
	width: 48rpx;
	height: 48rpx;
}

.tab-text {
	font-size: 20rpx;
	color: #666;
}

.up { 
	color: #ff4757; 
	background: linear-gradient(90deg, #ff4757, #ff7875);
	-webkit-background-clip: text;
	-webkit-text-fill-color: transparent;
}

.down { 
	color: #2ed573; 
	background: linear-gradient(90deg, #2ed573, #7bed9f);
	-webkit-background-clip: text;
	-webkit-text-fill-color: transparent;
}

.search-placeholder {
	font-size: 28rpx;
	color: #999;
}
</style>
