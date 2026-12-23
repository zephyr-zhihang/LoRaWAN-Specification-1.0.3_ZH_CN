# LoRaWAN 1.0.3 规范中文译本（中英对照）

> **在线阅读（在线电子书）**：<https://zephyr-zhihang.github.io/LoRaWAN-Specification-1.0.3_ZH_CN/>

本仓库是《LoRaWAN® Specification v1.0.3》（2018 年 7 月）社区中文译本的在线阅读版本，采用英文原文与中文译文逐段对照的排版，涵盖 LoRaWAN 物理层帧格式、MAC 帧格式、MAC 命令、终端激活、Class A/B/C、Class B 信标与时隙调度等内容，附术语表与修订记录。

## 译本来源与致谢

- 中文译文来自原作者 [xuzhenxing](https://github.com/openxzx) 的仓库 [openxzx/lorawan-specification-translation](https://github.com/openxzx/lorawan-specification-translation)（最后更新 2021-01），**本 fork 不改动译文正文**，仅补充在线电子书的构建脚本、目录整理与 GitHub Pages 部署，向原译者致谢。
- 原规范 *LoRaWAN® Specification v1.0.3* 及 LoRaWAN® 商标归 [LoRa Alliance®](https://lora-alliance.org/) 所有；译文版权归原译者，本仓库沿用上游的 `LICENSE` 文件。
- 相关版本：
  - 中文 PDF：[lorawan1.0.3.pdf](https://github.com/zephyr-zhihang/LoRaWAN-Specification-1.0.3_ZH_CN/raw/main/lorawan1.0.3/lorawan1.0.3.pdf)
  - LoRaWAN v1.0.2 中文译本（另一版本在线阅读）：<https://zephyr-zhihang.github.io/LoRaWAN-Specification_ZH_CN/>

## 阅读说明

- 每个段落先列英文原文（灰色小字），再列中文译文（深色正文），便于对照阅读与核对术语。
- 位域、帧格式等表格已整理为网页表格；原文中的公式、编号保留原样。
- 上游译文为社区自发翻译，部分段落尚未附中文或存在直译痕迹；如遇歧义，请以 LoRa Alliance 官方发布的英文规范（v1.0.3 / 后续 v1.0.4）为准。

## 本书目录

1. 介绍（Introduction）
2. LoRaWAN 选项介绍（Introduction on LoRaWAN options）
3. 物理消息格式（Physical Message Formats）
4. MAC 消息格式（MAC Message Formats）
5. MAC 命令（MAC Commands）
6. 终端激活（End-Device Activation）
7. 重传退避（Retransmissions back-off）
8. Class B 介绍（Introduction to Class B）
9. 下行同步网络发起下行的原理（Class B option）
10. Class B 模式的上行帧（Uplink frame in Class B mode）
11. 下行 Ping 帧格式（Downlink Ping frame format）
12. 信标的捕获与跟踪（Beacon acquisition and tracking）
13. Class B 下行时隙时序（Downlink slot timing）
14. Class B MAC 命令（Class B MAC commands）
15. 信标（Beaconing，Class B option）
16. Class B 单播/多播下行信道频率
17. Class C：持续监听终端（Continuously listening end-device）
- 附录：修订记录（Revisions）
- 附录：术语表（Glossary）

## 本地构建

```bash
npm ci
npm run build   # 构建产物输出到 _book/
```

构建脚本会把 `lorawan1.0.3/docs/` 下的双语 Markdown 在临时目录中整理为可读的网页章节，再交给 HonKit 生成静态站点；不会修改仓库内的译文原文。
