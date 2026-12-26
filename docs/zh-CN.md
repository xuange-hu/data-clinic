# DataClinic 中文快速入门

DataClinic 在本机检查 JSONL 数据中的格式问题、重复样本、训练与评估集泄漏，以及常见邮箱和凭据格式。报告只写行号和问题类型，不包含匹配到的原文。

## 环境和安装

需要 Node.js 22.20 或更新版本，无运行时第三方依赖。

```sh
git clone https://github.com/xuange-hu/data-clinic.git
cd data-clinic
npm test
```

## 扫描 JSONL

```sh
node src/cli.js scan examples/data.jsonl --html report.html
```

示例数据故意包含训练集和测试集泄漏，因此命令会生成报告并以退出码 1 结束。JSON 报告会输出到终端。退出码为 0 表示没有错误，1 表示发现数据错误，2 表示参数或文件操作失败。添加 `--fail-on-warning` 后，警告也会使退出码变为 1。HTML 报告只能写入新文件。

默认字段名为 `text`、`split` 和 `label`，可用 `--text`、`--split`、`--label` 指定其他字段。文本会进行空格整理和大小写归一后检查精确重复。近似重复是启发式检查，可通过 `--near 0` 关闭。

隐私检查会遍历 JSON 记录中的字符串值，包括嵌套字段，即使该行缺少默认文本字段也会检查。它只报告行号和类别，不输出邮箱或凭据内容。启发式检查可能漏报或误报，不能证明数据集安全。

## 已知限制

目前只读取最大 20 MB 的 JSONL 文件，并将输入整体载入内存。近似匹配限制候选数量，可能漏掉匹配。当前不检查 CSV、图片或二进制文件。

贡献前请阅读 [CONTRIBUTING.md](../CONTRIBUTING.md)。
