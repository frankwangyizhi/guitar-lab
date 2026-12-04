# Guitar Lab

一个可互动的吉他乐理学习网页：在指板上看和弦、音程、音阶，能听到声音。

## 内容

- 课程 `#/learn`：
  - 第 0 课 指板地图
  - 第 1 课 音程形状
  - 第 2 课 三和弦
  - 第 3 课 CAGED

  每课有讲解步骤和练习。进度存在浏览器本地。
- 工具 `#/tools/chord`：查和弦，看全琴颈按法，听扫弦。

## 运行

```bash
npm install      # 第一次
npm run dev      # 开发，浏览器打开 http://localhost:5173
npm test         # 跑单元测试
npm run build    # 打包到 dist/
```

设计文档：`docs/superpowers/specs/2026-12-04-guitar-lab-design.md`
