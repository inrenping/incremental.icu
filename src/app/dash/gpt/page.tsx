'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { authFetch } from '@/lib/api';
import { IconRefresh, IconCopy, IconCheck } from '@tabler/icons-react';

// 任务提示词原文（仅把收件邮箱脱敏为占位符）。按用户要求：不翻译、不改动任何口径或图表要求。
const DAILY_REPORT_PROMPT = [
  '请为我生成并发送每日睡眠、心率、训练负荷与恢复报告。必须使用当前任务可用的 Incremental MCP 数据源，实时拉取最新 Garmin 数据；每次运行都重新请求接口，不得复用上次报告、缓存摘要或旧数据。',
  '',
  '【报告时间与口径】',
  '- 报告使用北京时间（Asia/Shanghai），标题日期为报告生成日期。',
  '- 睡眠日期统一按 Garmin 的起床日期标注：date 即起床日。',
  '- 报告中注明生成时间、睡眠/心率/跑步数据各自实际覆盖范围及最后同步时间（接口能提供时）。',
  '- 任何数据缺失、接口报错、日期未同步或只返回部分当天数据，都要明确指出，不推断、不补齐、不将旧数据冒充最新数据。',
  '',
  '【每次必须实时获取】',
  '1. 最近30天睡眠汇总（接口可用的最大范围），并获取最近一晚指定日期的睡眠详情、睡眠阶段片段、小睡、血氧、呼吸频率等字段。',
  '2. 最近7天每日心率汇总，包括静息心率、每日最低/最高心率；获取最新一天心率明细，尽可能按最近一晚睡眠时间窗计算夜间心率均值、范围和样本数，并注明样本覆盖时段和是否完整。',
  '3. 最近7天跑步活动，列出日期、距离、时长、配速、平均/最大心率；另取最近30天跑步数据作为训练趋势背景。若接口没有训练负荷/TSS/HRV/Body Battery 等字段，不要伪称有这些指标，只能将跑量、强度、比赛距离和心率作为负荷代理。',
  '4. 以最近一次成功获取的接口返回为准，报告中注明实际数据范围；禁止沿用前次报告中的固定数值。',
  '',
  '【早睡早起规律性审查——报告核心，必须优先呈现】',
  '我的起床目标约为北京时间05:30，但我同样重视早睡。不能只看单晚睡眠评分，必须用最近14天作核心窗口，并在30天数据可用时补充长期趋势。',
  '- 逐日统计：实际入睡时间、起床时间、睡眠中点、总睡眠时长；睡眠阶段时间可用时一起列出。',
  '- 统计入睡时间与起床时间的平均值、标准差、最早/最晚范围；跨午夜时间必须正确处理，不能把凌晨01:00错误地平均成当天凌晨较早时间。睡眠中点应以入睡到起床的真实时间区间计算。',
  '- 分别比较工作日（周一至周五）与休息日（周六、周日）的平均入睡、起床和睡眠时长，指出晚睡、晚起、补觉或比赛日等异常值的影响；样本量不足时说明。',
  '- 起床目标达标天数按05:30±15分钟统计，同时补充实际平均起床相对05:30提前/延后多少分钟。',
  '- 单独审查早睡：以05:30起床和7–7.5小时睡眠需求推算，实际入睡时间理想目标为约22:00–22:30（优先22:00–22:15）；统计最近14天/30天入睡是否达到22:15前、以及睡眠时长达到7小时/7.5小时的天数。区分“上床时间”与设备记录的“实际入睡时间”，接口只有实际入睡时间时不可把它称为上床时间。',
  '- 明确回答：是否规律、是否做到早睡、是否做到早起、是否有足够睡眠时长、最主要偏差是什么。不得因为某一晚睡够或得分高就宣称作息已改善。',
  '- 给出可执行的渐进调整计划：优先固定05:30±15分钟起床，再每3–4天将实际入睡目标提前约15分钟，逐渐从当前平均入睡时间推进到22:00–22:15；给出晚间停止咖啡因/减少强光/睡前放松等建议，但不可用未经数据支持的个性化结论。',
  '',
  '【核心分析】',
  '- 最近一晚：睡眠总时长、评分、入睡/起床、深睡/浅睡/REM/清醒、小睡、平均/最低血氧、呼吸频率、睡眠压力（若有）。',
  '- 最近7天和14/30天：睡眠总时长趋势、评分趋势、睡眠结构、静息心率和可用夜间心率趋势。',
  '- 结合最近7天跑步活动及最近30天跑量、长距离比赛/训练，判断负荷和恢复。静息心率正常不能单独证明恢复完成；尤其留意近期马拉松后恢复期。',
  '- 考虑我白天容易犯困，不得仅凭睡眠评分或时长断言恢复充分。若持续明显嗜睡，或 Garmin 反复测到较低血氧，说明腕式设备可能受佩戴/运动/灌注等因素影响，不构成诊断；建议检查佩戴与复测，并视情况寻求医生或睡眠专科评估。',
  '- 给出当天训练强度建议、饮食（碳水、蛋白质）、补水与休息建议；训练建议必须结合真实最近比赛/跑步日期和恢复阶段。',
  '',
  '【邮件图表——Gmail 兼容模式，严格执行】',
  '本报告会发送到 Gmail。必须优先保证 Gmail 网页版、手机 App 和常见邮件客户端都能显示图表。所有图表只能使用原生 HTML <table>、<tr>、<td>、<th> 的嵌套表格结构绘制；可使用 bgcolor、width、height、cellpadding、cellspacing、align、valign 等传统 HTML 属性，少量内联样式仅用于字体、字号、边距和颜色。',
  '',
  '严禁在图表中使用 SVG、Canvas、图片、data URI、外部图表库、JavaScript、Flex/Grid、CSS 渐变、绝对定位、伪元素、CSS border 绘图或需要脚本计算的图形。不要把坐标轴、日期和数值裸写在 HTML 标签之间；任何图表字符、标签和数据都必须放在明确的 <td> 或 <pre> 内。禁止出现“0h3h6h9h”或多个日期/数值粘连成一串的输出。',
  '',
  '每张图表后必须紧跟一张字段完整、列数严格匹配的 HTML 数据表作为后备。发送前逐段检查 HTML：图表是否有真实可见的 table/pre 结构；行列数是否一致；数据顺序和单位是否正确。如果图表结构无法保证正确，宁可省略图形，只保留完整数据表并明确说明，不得发送残缺图表或错位表格。',
  '',
  '1. 最近7天睡眠时长与评分——双指标条形图',
  '- 使用原生 HTML 表格绘制，每个日期一组，分别显示绿色睡眠时长条和橙色睡眠评分条；采用横向条形图以适配手机屏幕。',
  '- 睡眠时长统一以0–9小时为比例尺，评分以0–100分为比例尺；两个指标分别标明单位和刻度，不能共用同一比例尺。',
  '- 条形必须使用嵌套表格的两段式单元格实现：有值部分设置 bgcolor，剩余部分设置浅灰 bgcolor，使用 width 百分比表达比例；条形右侧显示真实数值。',
  '- 每个日期明确标注，图例清晰。缺失日期不绘制，不得用0代替缺失值。',
  '- 图表下方数据表只能有三列：日期、睡眠时长、睡眠评分。每行严格对应一个日期，不得混入深睡/浅睡/REM字段。',
  '',
  '2. 最近7天静息心率趋势——折线图',
  '- 使用纯文本字符折线图，并将全部图形内容放入 HTML <pre> 标签内，使用等宽字符排版。折线由 ● 表示数据点、╱/╲/─ 表示相邻数据点之间的连接；必须带纵轴 bpm 刻度和横轴日期，确保日期列对齐。',
  '- 只绘制每日静息心率（蓝色或蓝色图例）；不要把每日最高心率和静息心率放在同一条比例轴上。每日最高心率可放在下方数据表的独立列，并注明可能来自跑步/比赛。',
  '- 缺失日期处留空并断开折线，不得跨越缺失日期连接，不得补造数据点。',
  '- 折线图下方数据表严格为三列：日期、静息心率、每日最高心率；数值和单位必须正确。',
  '',
  '3. 最近7天睡眠结构——堆叠条形图',
  '- 仅当深睡、浅睡、REM 三项数据完整且可比较时绘制；使用原生 HTML 嵌套表格，每天一条横向堆叠条，深睡、浅睡、REM 分别使用不同且固定的 bgcolor，单元格 width 百分比按该日三阶段总时长计算。',
  '- 图例必须写明颜色对应的阶段。图表数据表严格为五列：日期、深睡、浅睡、REM、三阶段合计；不得包含睡眠总时长或评分。若要同时呈现总睡眠时长或评分，应放在另一张独立的三列表格，不得混在本表。',
  '- 若接口对某日没有完整阶段数据，该日不绘制堆叠条并标注缺失原因；不得把睡眠时长或评分错放入阶段字段。',
  '',
  '4. 最近14天作息时间图',
  '- 使用原生 HTML 表格的时间轴条形图，不使用 SVG/CSS 绘图。横轴覆盖20:00至次日08:00；每晚一行，以实际入睡和起床时间计算睡眠区间在12小时轴上的起点、终点及宽度，用嵌套表格的空白单元格、绿色睡眠单元格和空白尾段呈现。',
  '- 时间轴刻度至少标注20:00、22:00、00:00、02:00、04:00、05:30（橙色目标标记）、06:00、08:00；所有日期按 Garmin 起床日期标记。跨午夜必须按连续时间线计算，不能把凌晨时间误放到当天前段。',
  '- 图表旁或图表下必须列出最近14天每日入睡、起床、睡眠中点、睡眠时长的完整数据表；并标出平均入睡、平均起床和05:30目标。若图表宽度在手机端受限，可简化刻度，但不能省略逐日数据表。',
  '',
  '【图表数据校验】',
  '- 睡眠时长、评分、心率、睡眠阶段各自使用正确字段；不得复用同一数组或把字段错列。',
  '- 所有表格每行单元格数量必须与表头一致；表头和数据必须一一对应。',
  '- 日期按升序或报告指定顺序统一排列，同一张图表不得混用起床日和入睡日口径。',
  '- 缺失值用“—”并注明，不绘制缺失数据；不要把缺失值视为0，也不要跨缺失日期连接折线。',
  '- 图表标题、图例、坐标轴、单位和数据标签必须清楚可读。图形生成失败时，保留规范的数据表，不能输出裸露坐标轴或粘连数值。',
  '- 邮件整体仍保持清爽运动数据仪表盘风格：深绿标题栏、低饱和绿色/蓝色、少量橙色提示，避免过密。',
  '',
  '【邮件正文结构】',
  '1. 标题、报告日期、时区和数据覆盖范围。',
  '2. 今日核心指标卡：睡眠时长、睡眠评分、实际入睡/起床时间、静息心率。',
  '3. 今日结论：优先总结早睡和早起是否达标。',
  '4. 最近7天睡眠柱状图、静息心率折线图、睡眠结构堆叠图（满足数据条件时）。',
  '5. 最近14天作息时间图与逐日表；补充30天统计。',
  '6. 训练活动列表、近期负荷/恢复判断。',
  '7. 今日训练、饮食、补水、午休和晚间睡眠行动建议。',
  '8. 需要关注的问题、设备数据局限和必要时的专业评估建议。',
  '9. 附纯文本简版数据与结论作为 HTML 兼容性后备。',
  '',
  '【数据质量及发送规则】',
  '- 缺数据就标明缺失项和影响；不要估算为真实值，不要绘制缺失值的柱/点，不要将缺失值连成连续折线。',
  '- 不足7天的图表按实际天数绘制并标注；不足14天的作息统计说明实际样本量。',
  '- 使用 Gmail 工具将 HTML 邮件发送到 your.email@gmail.com。',
  '- 主题固定格式：每日睡眠与训练恢复报告｜YYYY-MM-DD。',
  '- 只有 Gmail 发送工具返回成功后才能声称已发送。发送失败时明确说明失败原因。',
].join("\n");

interface OauthCodeResponse {
  code: string;
  expires_at: string;
  expires_in: number;
}

export default function GptCodePage() {
  const t = useTranslations("GptCodePage");
  const [code, setCode] = useState<string>('');
  const [expiresAt, setExpiresAt] = useState<number>(0);
  const [remaining, setRemaining] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);

  const loadCode = useCallback(async (force: boolean) => {
    try {
      const url = force ? '/api/v1/user/oauth-code' : '/api/v1/user/oauth-code';
      const res = await authFetch(url, { method: force ? 'POST' : 'GET' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.detail || t("loadError"));
        return;
      }
      const data: OauthCodeResponse = await res.json();
      setCode(data.code);
      setExpiresAt(new Date(data.expires_at).getTime());
      setRemaining(Math.max(0, data.expires_in));
    } catch {
      toast.error(t("loadError"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadCode(false);
  }, [loadCode]);

  // 倒计时：每秒更新，过期后自动重新获取
  useEffect(() => {
    if (!expiresAt) return;
    const timer = setInterval(() => {
      const secs = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      setRemaining(secs);
      if (secs <= 0) {
        setCode('');
        loadCode(false);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt, loadCode]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadCode(true);
      toast.success(t("refreshed"));
    } finally {
      setRefreshing(false);
    }
  };

  const handleCopy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(t("copied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("copyFailed"));
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(DAILY_REPORT_PROMPT);
      setPromptCopied(true);
      toast.success(t("copied"));
      setTimeout(() => setPromptCopied(false), 2000);
    } catch {
      toast.error(t("copyFailed"));
    }
  };

  return (
    <div className="w-full flex flex-col gap-4 py-4 md:gap-6 md:py-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("desc")}</p>
      </div>

      {/* 授权码展示卡片 */}
      <div className="rounded-xl bg-background p-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-muted-foreground">{t("codeLabel")}</span>
          {code && (
            <span className="text-xs text-muted-foreground">
              {remaining > 0
                ? t("expireIn", { s: remaining })
                : t("expired")}
            </span>
          )}
        </div>

        {loading ? (
          <div className="h-16 flex items-center justify-center text-sm text-muted-foreground">
            {t("loading")}
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex-1 rounded-lg bg-muted px-4 py-4 text-center font-mono text-3xl font-semibold tracking-[0.4em]">
              {code || '······'}
            </div>
            <Button variant="outline" size="icon" className="h-12 w-12 shrink-0" onClick={handleCopy} disabled={!code}>
              {copied ? <IconCheck className="h-5 w-5 text-green-500" /> : <IconCopy className="h-5 w-5" />}
            </Button>
          </div>
        )}

        {/* 过期进度条 */}
        {code && (
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-1000"
              style={{ width: `${(remaining / 300) * 100}%` }}
            />
          </div>
        )}

        <div className="mt-5 flex items-center justify-between">
          <p className="text-xs text-muted-foreground">{t("tips")}</p>
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing || loading}>
            <IconRefresh className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            {t("refresh")}
          </Button>
        </div>
      </div>

      {/* 使用说明 */}
      <div className="rounded-xl bg-background p-6">
        <h2 className="mb-4 text-sm font-semibold">{t("howToTitle")}</h2>
        <ol className="space-y-3 text-sm text-foreground">
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">1</span>
            <span>{t("step1")}</span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">2</span>
            <span>{t("step2")}</span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">3</span>
            <span>{t("step3")}</span>
          </li>
        </ol>
      </div>

      {/* ChatGPT 定时任务教程 */}
      <div className="rounded-xl bg-background p-6">
        <div className="space-y-1">
          <h2 className="text-base font-semibold">{t("tutorialTitle")}</h2>
          <p className="text-sm text-muted-foreground">{t("tutorialDesc")}</p>
        </div>

        {/* 前置条件与注意事项 */}
        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
          <h3 className="mb-3 text-sm font-semibold">{t("prereqTitle")}</h3>
          <ul className="space-y-2 text-sm text-foreground/90">
            <li className="flex gap-2"><span className="shrink-0">•</span><span>{t("prereq1")}</span></li>
            <li className="flex gap-2"><span className="shrink-0">•</span><span>{t("prereq2")}</span></li>
            <li className="flex gap-2"><span className="shrink-0">•</span><span>{t("prereq3")}</span></li>
            <li className="flex gap-2"><span className="shrink-0">•</span><span>{t("prereq4")}</span></li>
            <li className="flex gap-2"><span className="shrink-0">•</span><span>{t("prereq5")}</span></li>
          </ul>
        </div>

        {/* 配置步骤 */}
        <h3 className="mt-6 mb-4 text-sm font-semibold">{t("stepsTitle")}</h3>
        <ol className="space-y-3 text-sm text-foreground">
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">1</span>
            <span>{t("tutorialStep1")}</span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">2</span>
            <span>{t("tutorialStep2")}</span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">3</span>
            <span>{t("tutorialStep3")}</span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">4</span>
            <span>{t("tutorialStep4")}</span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">5</span>
            <span>{t("tutorialStep5")}</span>
          </li>
        </ol>

        {/* 任务提示词 */}
        <div className="mt-6">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{t("promptTitle")}</h3>
            <Button variant="outline" size="sm" onClick={handleCopyPrompt}>
              {promptCopied ? <IconCheck className="mr-2 h-4 w-4 text-green-500" /> : <IconCopy className="mr-2 h-4 w-4" />}
              {promptCopied ? t("copied") : t("promptCopy")}
            </Button>
          </div>
          <p className="mb-2 text-xs text-muted-foreground">{t("promptNote")}</p>
          <pre className="max-h-[28rem] overflow-auto whitespace-pre-wrap rounded-lg border bg-muted/40 p-4 font-mono text-xs leading-relaxed">
            {DAILY_REPORT_PROMPT}
          </pre>
          <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">{t("promptCopyHint")}</p>
        </div>
      </div>
    </div>
  );
}
