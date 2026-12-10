# Kevin's Birthday Galaxy

一个原创实现的响应式生日祝福静态网站，设计灵感来自 GitHub 上 yanami-sec 的 Birthday Galaxy。页面结构、文案、样式与交互代码均为本项目重新编写，并非原仓库的复制。

## 本地预览

最简单的方法：在此文件夹打开终端，运行：

```bash
python -m http.server 8765
```

然后访问 <http://127.0.0.1:8765>。

也可以使用 VS Code 的 Live Server 打开 `index.html`。

## 功能

- 输入收祝福者名字，打开生日惊喜
- 星点动态背景与生日主视觉
- 36 张可点击祝福卡片组成爱心
- 专属兴趣章节：火锅热气动画、JJLIN 演唱会氛围、游泳池水波动画；点击卡片可展开专属祝福
- 响应式布局：适配手机竖屏、平板与 PC 宽屏，按钮支持触控
- 可调整蛋糕层数、颜色、装饰和蛋糕文字
- 长按许愿、吹灭蜡烛与彩纸动画
- 专属生日祝福信
- 可选择本地音频文件作为背景音乐（默认静音，不附带版权音乐；可自行选择有权使用的音乐）
- 适配桌面端与手机浏览器

## 个性化修改

1. 默认祝福语在 `app.js` 开头的 `wishes` 数组中。
2. 生日信正文在 `index.html` 的 `#letterBody` 区域中修改。
3. 页面配色、字体、布局在 `style.css` 中修改。
4. 如需加入照片，可在 `index.html` 中增加图片区域，并将图片放入本文件夹。

## 隐私

姓名只用于当前页面显示，不会发送到服务器。生日日期输入框目前仅作为开场可选信息，不会被保存或上传。选择的音乐只在当前浏览器会话中播放。

## 参考

- 原项目：<https://github.com/yanami-sec/birthday-galaxy>
- 原项目演示：<https://yanami-sec.github.io/birthday/>


## One-time local Three.js setup

Before uploading to GitHub Pages, download the official Three.js r128 browser
build from:
https://raw.githubusercontent.com/mrdoob/three.js/r128/build/three.min.js

Save it as `vendor/three.min.js` in this project. The 3D cake then loads
Three.js from this repository rather than from an external CDN.
