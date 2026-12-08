# Guitar Lab

[English](README.md)

一个可互动的吉他乐理学习网页：在指板上看和弦、音程、音阶，能听到声音。

在线试用：https://frankwangyizhi.github.io/guitar-lab/

## 内容

- 课程 `#/learn`：
  - 第 0 课 指板地图
  - 第 1 课 音程形状
  - 第 2 课 三和弦
  - 第 3 课 和弦类型
  - 第 4 课 CAGED
  - 第 5 课 调内和弦
  - 第 6 课 和弦进行
  - 第 7 课 音阶指型
  - 第 8 课 调式

  每课有讲解步骤和练习。进度存在浏览器本地。
- 工具：
  - `#/tools/chord` 查和弦：点选根音和类型，看全琴颈按法，听扫弦；
  - `#/tools/key` 查调：七个调式（Ionian 到 Locrian）的音阶和调内和弦，大调、小调还能看五声音阶；
  - `#/tools/progression` 和弦进行：点常用套路或调内和弦拼一串，循环播放，换调。
- 右上角可以切换中文 / English，选择会记住；课程讲解和练习题也都有英文版。

## 运行

```bash
npm install      # 第一次
npm run dev      # 开发，浏览器打开 http://localhost:5173
npm test         # 跑单元测试
npm run build    # 打包到 dist/
```

## 发布

推到 `main` 后，GitHub Actions（`.github/workflows/deploy.yml`）会跑测试、打包，发布到 GitHub Pages：https://frankwangyizhi.github.io/guitar-lab/

另有一份 Claude 私人 artifact：https://claude.ai/artifact/UQE6WgXSeLwxFeNTTb2hqg 。更新时重新 build，再用 publish_files 带上 slug 和 base_version、`mode: "replace"` 发布到同一个 artifact。

设计文档：`docs/superpowers/specs/2026-12-04-guitar-lab-design.md`

## 许可

代码用 [MIT 许可](LICENSE)。`public/samples/` 里的吉他采样不在其内，沿用原来的 CC BY 3.0（出处见 `public/samples/guitar-acoustic/CREDITS.txt`）。
