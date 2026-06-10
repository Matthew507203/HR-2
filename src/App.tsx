'use client';

import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Database,
  Download,
  Factory,
  FileText,
  Filter,
  LineChart,
  MapPinned,
  PackageCheck,
  RefreshCcw,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  X
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { companies, dataSourceStatuses, jobs, lastUpdatedAt, news, talentMovements } from './data/mockData';
import { apiRoutes } from './services/api';
import type { Company, DataSourceStatus, Job, News, Sentiment, TalentMovement } from './types/intelligence';

type SortBy = 'hiringScore' | 'newJobs7d' | 'sentiment';
type SentimentFilter = Sentiment | 'all';

const sentimentMeta: Record<Sentiment, { label: string; className: string; dotClassName: string; rank: number }> = {
  positive: {
    label: '正面',
    className: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dotClassName: 'bg-emerald-500',
    rank: 3
  },
  neutral: {
    label: '中性',
    className: 'bg-amber-50 text-amber-700 ring-amber-200',
    dotClassName: 'bg-amber-500',
    rank: 2
  },
  negative: {
    label: '负面',
    className: 'bg-rose-50 text-rose-700 ring-rose-200',
    dotClassName: 'bg-rose-500',
    rank: 1
  }
};

const sourceStatusMeta: Record<DataSourceStatus['status'], { label: string; className: string; icon: LucideIcon }> = {
  synced: {
    label: '已同步',
    className: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    icon: CheckCircle2
  },
  syncing: {
    label: '同步中',
    className: 'bg-blue-50 text-blue-700 ring-blue-200',
    icon: RefreshCcw
  },
  warning: {
    label: '需关注',
    className: 'bg-amber-50 text-amber-700 ring-amber-200',
    icon: CircleAlert
  }
};

const categoryTone: Record<News['category'], string> = {
  招聘动态: 'bg-blue-50 text-blue-700 ring-blue-200',
  产品发布: 'bg-teal-50 text-teal-700 ring-teal-200',
  财报: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  舆情: 'bg-amber-50 text-amber-700 ring-amber-200',
  组织调整: 'bg-rose-50 text-rose-700 ring-rose-200'
};

const sortLabels: Record<SortBy, string> = {
  hiringScore: '招聘活跃度',
  newJobs7d: '新增岗位',
  sentiment: '舆情状态'
};

const cn = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(' ');

const normalize = (value: string) => value.toLocaleLowerCase('zh-CN').replace(/\s+/g, '');

const matchesText = (query: string, values: Array<string | number | undefined>) => {
  if (!query) return true;
  return values.some((value) => normalize(String(value ?? '')).includes(query));
};

const classifyRoleFamily = (text: string) => {
  if (/算法|slam|ai|声学|嵌入式|芯片|bms|软件|显示/.test(normalize(text))) return '技术研发';
  if (/产品/.test(text)) return '产品经理';
  if (/销售|渠道|品牌|内容|运营|海外/.test(text)) return '市场销售';
  if (/供应链|采购|质量|制造|测试/.test(text)) return '供应链制造';
  return '其他岗位';
};

const buildReportText = (
  company: Company,
  companyJobs: Job[],
  companyNews: News[],
  companyTalent: TalentMovement[]
) => {
  const jobLines = companyJobs.slice(0, 5).map((job) => `- ${job.title}｜${job.department}｜${job.location}｜${job.salaryRange}`);
  const talentLines = companyTalent
    .slice(0, 5)
    .map((movement) => `- ${movement.personName}：${movement.fromCompany} -> ${movement.toCompany}｜${movement.role}`);
  const newsLines = companyNews.slice(0, 5).map((item) => `- ${item.category}｜${item.title}`);

  return [
    `同行业招聘情报简报 - ${company.name}`,
    `生成时间：${lastUpdatedAt}`,
    '',
    `目标公司：${company.name}`,
    `领域：${company.industry}`,
    `招聘动态摘要：${company.summary}`,
    `当前在招：${company.activeJobs} 个，近 7 天新增：${company.newJobs7d} 个，招聘活跃度：${company.hiringScore}/100`,
    '',
    '新增岗位：',
    ...(jobLines.length ? jobLines : ['- 暂无匹配岗位']),
    '',
    '重点人才流动：',
    ...(talentLines.length ? talentLines : ['- 暂无匹配流动记录']),
    '',
    '近期新闻：',
    ...(newsLines.length ? newsLines : ['- 暂无匹配新闻']),
    '',
    `舆情摘要：${company.sentimentSummary}`,
    '',
    '建议关注点：',
    `- 关注 ${company.tags.slice(0, 3).join('、')} 相关岗位的新增节奏`,
    `- 对标 ${company.salaryBands[0]?.role ?? '核心岗位'} 薪酬区间：${company.salaryBands[0]?.range ?? '待补充'}`,
    '- 跟踪关键部门负责人和专家级人才流向'
  ].join('\n');
};

function App() {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('hiringScore');
  const [sentimentFilter, setSentimentFilter] = useState<SentimentFilter>('all');
  const [selectedCompanyId, setSelectedCompanyId] = useState(companies[0].id);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isSourceOpen, setIsSourceOpen] = useState(false);

  const query = normalize(searchTerm);

  const companyById = useMemo(() => new Map(companies.map((company) => [company.id, company])), []);
  const selectedCompany = companyById.get(selectedCompanyId) ?? companies[0];

  const getCompanyName = (companyId: string) => companyById.get(companyId)?.name ?? companyId;

  const jobMatches = (job: Job) =>
    matchesText(query, [
      job.title,
      job.department,
      job.location,
      job.salaryRange,
      job.source,
      job.postedAt,
      getCompanyName(job.companyId)
    ]);

  const newsMatches = (item: News) =>
    matchesText(query, [
      item.title,
      item.source,
      item.category,
      item.publishedAt,
      item.summary,
      getCompanyName(item.companyId)
    ]);

  const talentMatches = (movement: TalentMovement) =>
    matchesText(query, [
      movement.personName,
      movement.fromCompany,
      movement.toCompany,
      movement.role,
      movement.department,
      movement.level,
      movement.date
    ]);

  const filteredJobs = useMemo(() => jobs.filter(jobMatches), [query]);
  const filteredNews = useMemo(() => news.filter(newsMatches), [query]);
  const filteredTalent = useMemo(() => talentMovements.filter(talentMatches), [query]);

  const visibleCompanies = useMemo(() => {
    const result = companies
      .filter((company) => sentimentFilter === 'all' || company.sentiment === sentimentFilter)
      .filter((company) => {
        if (!query) return true;

        const directMatch = matchesText(query, [
          company.name,
          company.industry,
          company.tags.join(' '),
          company.summary,
          company.headquarters,
          company.keyProducts.join(' '),
          company.financeSummary,
          company.sentimentSummary
        ]);

        const relatedJobMatch = jobs.some((job) => job.companyId === company.id && jobMatches(job));
        const relatedNewsMatch = news.some((item) => item.companyId === company.id && newsMatches(item));
        const relatedTalentMatch = talentMovements.some(
          (movement) =>
            (movement.fromCompany === company.name || movement.toCompany === company.name) && talentMatches(movement)
        );

        return directMatch || relatedJobMatch || relatedNewsMatch || relatedTalentMatch;
      });

    return [...result].sort((a, b) => {
      if (sortBy === 'sentiment') return sentimentMeta[b.sentiment].rank - sentimentMeta[a.sentiment].rank;
      return b[sortBy] - a[sortBy];
    });
  }, [query, sentimentFilter, sortBy]);

  useEffect(() => {
    if (!visibleCompanies.length) return;
    if (!visibleCompanies.some((company) => company.id === selectedCompanyId)) {
      setSelectedCompanyId(visibleCompanies[0].id);
    }
  }, [selectedCompanyId, visibleCompanies]);

  const selectedJobs = useMemo(() => {
    const list = jobs.filter((job) => job.companyId === selectedCompany.id);
    return query ? list.filter(jobMatches) : list;
  }, [query, selectedCompany.id]);

  const selectedNews = useMemo(() => {
    const list = news.filter((item) => item.companyId === selectedCompany.id);
    return query ? list.filter(newsMatches) : list;
  }, [query, selectedCompany.id]);

  const selectedTalent = useMemo(() => {
    const list = talentMovements.filter(
      (movement) => movement.fromCompany === selectedCompany.name || movement.toCompany === selectedCompany.name
    );
    return query ? list.filter(talentMatches) : list;
  }, [query, selectedCompany.name]);

  const talentMapRows = query ? filteredTalent : talentMovements;

  const roleFamilyData = useMemo(() => {
    const source = query ? filteredJobs : jobs;
    const grouped = source.reduce<Record<string, number>>((acc, job) => {
      const family = classifyRoleFamily(`${job.title}${job.department}`);
      acc[family] = (acc[family] ?? 0) + 1;
      return acc;
    }, {});

    return Object.entries(grouped)
      .map(([family, count]) => ({ family, count }))
      .sort((a, b) => b.count - a.count);
  }, [query, filteredJobs]);

  const selectedInboundSources = useMemo(() => {
    const grouped = talentMovements
      .filter((movement) => movement.toCompany === selectedCompany.name)
      .reduce<Record<string, number>>((acc, movement) => {
        acc[movement.fromCompany] = (acc[movement.fromCompany] ?? 0) + 1;
        return acc;
      }, {});

    return Object.entries(grouped).map(([company, count]) => ({ company, count }));
  }, [selectedCompany.name]);

  const totalActiveJobs = visibleCompanies.reduce((sum, company) => sum + company.activeJobs, 0);
  const totalNewJobs = visibleCompanies.reduce((sum, company) => sum + company.newJobs7d, 0);
  const avgHiringScore = visibleCompanies.length
    ? Math.round(visibleCompanies.reduce((sum, company) => sum + company.hiringScore, 0) / visibleCompanies.length)
    : 0;

  const handleDownloadReport = () => {
    const text = buildReportText(selectedCompany, selectedJobs, selectedNews, selectedTalent);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${selectedCompany.name}-招聘情报简报.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-mist text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-900 text-white">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-normal text-brand-900">同行业招聘情报看板</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="h-3.5 w-3.5" />
                  每日更新
                </span>
                <span>最近更新时间：{lastUpdatedAt}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-3 lg:max-w-4xl lg:flex-row lg:items-center lg:justify-end">
            <label className="relative flex-1 lg:max-w-xl">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="搜索公司、岗位、新闻、人才流动，如：算法工程师、声学、海外销售"
                className="h-11 w-full rounded-lg border border-line bg-white pl-10 pr-4 text-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              />
            </label>
            <div className="flex gap-2">
              <button className="btn-secondary" onClick={() => setIsSourceOpen(true)}>
                <Database className="h-4 w-4" />
                数据源状态
              </button>
              <button className="btn-primary" onClick={() => setIsReportOpen(true)}>
                <Download className="h-4 w-4" />
                导出报告
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-5 py-6">
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            icon={Building2}
            label="匹配公司"
            value={`${visibleCompanies.length}/${companies.length}`}
            note={query ? '已按关键词过滤' : '预置同行公司'}
          />
          <MetricCard
            icon={BriefcaseBusiness}
            label="当前在招岗位"
            value={totalActiveJobs.toLocaleString('zh-CN')}
            note={`近 7 天新增 ${totalNewJobs} 个`}
          />
          <MetricCard icon={Activity} label="平均招聘活跃度" value={`${avgHiringScore}`} note="满分 100，越高越活跃" />
          <MetricCard
            icon={Users}
            label="人才流动记录"
            value={`${query ? filteredTalent.length : talentMovements.length}`}
            note="含流入、流出与关键岗位"
          />
        </section>

        <section className="mt-5 flex flex-col gap-3 rounded-xl border border-line bg-white p-4 shadow-panel xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
              <Filter className="h-4 w-4 text-brand-700" />
              看板筛选
            </span>
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value as SortBy)} className="select-control">
              {Object.entries(sortLabels).map(([value, label]) => (
                <option value={value} key={value}>
                  按{label}排序
                </option>
              ))}
            </select>
            <select
              value={sentimentFilter}
              onChange={(event) => setSentimentFilter(event.target.value as SentimentFilter)}
              className="select-control"
            >
              <option value="all">全部舆情</option>
              <option value="positive">正面</option>
              <option value="neutral">中性</option>
              <option value="negative">负面</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-slate-500">
            {Object.values(apiRoutes).map((route) => (
              <span key={route} className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-600">
                {route}
              </span>
            ))}
          </div>
        </section>

        {query && (
          <section className="mt-5 grid gap-4 lg:grid-cols-4">
            <SearchResultStat label="公司" value={visibleCompanies.length} />
            <SearchResultStat label="岗位" value={filteredJobs.length} />
            <SearchResultStat label="新闻" value={filteredNews.length} />
            <SearchResultStat label="人才流动" value={filteredTalent.length} />
          </section>
        )}

        <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(460px,0.95fr)]">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="section-title">公司看板</h2>
              <span className="text-sm text-slate-500">点击卡片查看详情</span>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              {visibleCompanies.map((company) => (
                <CompanyCard
                  key={company.id}
                  company={company}
                  selected={company.id === selectedCompany.id}
                  onSelect={() => setSelectedCompanyId(company.id)}
                />
              ))}
            </div>
            {!visibleCompanies.length && (
              <EmptyState title="没有匹配的公司" description="换一个关键词，或清空舆情筛选后再试。" />
            )}
          </div>

          <CompanyDetail
            company={selectedCompany}
            jobs={selectedJobs}
            newsItems={selectedNews}
            talent={selectedTalent}
            hasSearch={Boolean(query)}
          />
        </section>

        <TalentMapSection
          rows={talentMapRows}
          roleFamilyData={roleFamilyData}
          selectedCompany={selectedCompany}
          inboundSources={selectedInboundSources}
          hasSearch={Boolean(query)}
        />
      </main>

      {isReportOpen && (
        <ReportModal
          company={selectedCompany}
          jobs={selectedJobs}
          newsItems={selectedNews}
          talent={selectedTalent}
          onClose={() => setIsReportOpen(false)}
          onDownload={handleDownloadReport}
        />
      )}

      {isSourceOpen && <SourceModal statuses={dataSourceStatuses} onClose={() => setIsSourceOpen(false)} />}
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  note
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-white p-4 shadow-panel">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold text-brand-900">{value}</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500">{note}</p>
    </div>
  );
}

function SearchResultStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-line bg-white px-4 py-3">
      <div className="text-xs text-slate-500">关键词匹配{label}</div>
      <div className="mt-1 text-2xl font-semibold text-brand-900">{value}</div>
    </div>
  );
}

function CompanyCard({ company, selected, onSelect }: { company: Company; selected: boolean; onSelect: () => void }) {
  const sentiment = sentimentMeta[company.sentiment];

  return (
    <button
      onClick={onSelect}
      className={cn(
        'group rounded-xl border bg-white p-4 text-left shadow-panel transition hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-lg',
        selected ? 'border-brand-500 ring-4 ring-brand-100' : 'border-line'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold text-brand-900">{company.name}</h3>
            <span className={cn('badge ring-1', sentiment.className)}>
              <span className={cn('h-1.5 w-1.5 rounded-full', sentiment.dotClassName)} />
              {sentiment.label}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">{company.industry}</p>
        </div>
        <ArrowRight className={cn('h-5 w-5 transition', selected ? 'text-brand-700' : 'text-slate-300 group-hover:text-brand-700')} />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <MiniStat label="在招" value={company.activeJobs} />
        <MiniStat label="7天新增" value={company.newJobs7d} />
        <MiniStat label="活跃度" value={company.hiringScore} />
      </div>

      <div className="mt-4">
        <div className="mb-1 flex justify-between text-xs text-slate-500">
          <span>招聘活跃度</span>
          <span>{company.hiringScore}/100</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-gradient-to-r from-tealmark to-brand-700" style={{ width: `${company.hiringScore}%` }} />
        </div>
      </div>

      <p className="summary-clamp mt-4 text-sm leading-6 text-slate-600">{company.summary}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {company.tags.slice(0, 4).map((tag) => (
          <span key={tag} className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">
            {tag}
          </span>
        ))}
      </div>
    </button>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-lg font-semibold text-brand-900">{value}</div>
    </div>
  );
}

function CompanyDetail({
  company,
  jobs: companyJobs,
  newsItems,
  talent,
  hasSearch
}: {
  company: Company;
  jobs: Job[];
  newsItems: News[];
  talent: TalentMovement[];
  hasSearch: boolean;
}) {
  const sentiment = sentimentMeta[company.sentiment];
  const productNews = newsItems.filter((item) => item.category === '产品发布');
  const financeNews = newsItems.filter((item) => item.category === '财报');

  return (
    <aside className="detail-panel">
      <div className="flex flex-col gap-3 border-b border-line pb-4 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-semibold text-brand-900">{company.name}</h2>
            <span className={cn('badge ring-1', sentiment.className)}>{sentiment.label}舆情</span>
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-600">{company.summary}</p>
        </div>
        <div className="grid min-w-48 grid-cols-2 gap-2 text-sm">
          <InfoPill label="总部" value={company.headquarters} />
          <InfoPill label="规模" value={company.scale} />
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <InfoPill label="成立时间" value={company.founded} />
        <InfoPill label="官网" value={company.website} />
        <InfoPill label="当前在招" value={`${company.activeJobs} 个岗位`} />
      </div>

      <div className="mt-6">
        <PanelHeader icon={LineChart} title="招聘动态趋势" subtitle="近 7 天在招与新增岗位" />
        <div className="chart-box">
          <RecruitmentTrendChart data={company.recruitmentTrend} />
        </div>
      </div>

      <div className="mt-6">
        <PanelHeader icon={BriefcaseBusiness} title="热招岗位" subtitle={hasSearch ? '已按关键词过滤' : '职位、部门、薪酬与来源'} />
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>岗位</th>
                <th>部门</th>
                <th>地点</th>
                <th>薪酬</th>
              </tr>
            </thead>
            <tbody>
              {companyJobs.map((job) => (
                <tr key={job.id}>
                  <td>
                    <div className="font-medium text-slate-800">{job.title}</div>
                    <div className="text-xs text-slate-400">{job.source} · {job.postedAt}</div>
                  </td>
                  <td>{job.department}</td>
                  <td>{job.location}</td>
                  <td>{job.salaryRange}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!companyJobs.length && <EmptyState title="暂无匹配岗位" description="当前关键词下没有该公司的岗位记录。" compact />}
        </div>
      </div>

      <div className="mt-6">
        <PanelHeader icon={Factory} title="重点部门/组织架构" subtitle="模拟组织观察口径" />
        <div className="org-grid">
          {company.orgNodes.map((node) => (
            <div className="org-node" key={node.name}>
              <div className="flex items-center justify-between gap-2">
                <h4>{node.name}</h4>
                <span>{node.headcount} 人</span>
              </div>
              <p>{node.focus}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <DetailBlock icon={PackageCheck} title="产品发布动态">
          {productNews.length ? (
            productNews.map((item) => <NewsLine key={item.id} item={item} />)
          ) : (
            <p className="text-sm leading-6 text-slate-600">{company.keyProducts.join('、')} 为当前重点跟踪产品线。</p>
          )}
        </DetailBlock>
        <DetailBlock icon={TrendingUp} title="财报/经营动态">
          {financeNews.length ? (
            financeNews.map((item) => <NewsLine key={item.id} item={item} />)
          ) : (
            <p className="text-sm leading-6 text-slate-600">{company.financeSummary}</p>
          )}
        </DetailBlock>
      </div>

      <div className="mt-6">
        <PanelHeader icon={FileText} title="近期新闻与舆情摘要" subtitle="招聘、产品、财报、组织调整" />
        <div className="space-y-3">
          {newsItems.map((item) => (
            <article className="news-row" key={item.id}>
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn('badge ring-1', categoryTone[item.category])}>{item.category}</span>
                <span className="text-xs text-slate-400">{item.source} · {item.publishedAt}</span>
              </div>
              <h4>{item.title}</h4>
              <p>{item.summary}</p>
            </article>
          ))}
          {!newsItems.length && <EmptyState title="暂无匹配新闻" description="当前关键词下没有该公司的新闻记录。" compact />}
        </div>
        <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-600">
          <span className="font-medium text-slate-800">舆情摘要：</span>
          {company.sentimentSummary}
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <DetailBlock icon={Sparkles} title="薪酬区间">
          <div className="space-y-3">
            {company.salaryBands.map((band) => (
              <div key={band.role} className="salary-row">
                <div>
                  <div className="font-medium text-slate-800">{band.role}</div>
                  <div className="text-xs text-slate-400">市场参考 {band.percentile}</div>
                </div>
                <div className="text-sm font-semibold text-brand-900">{band.range}</div>
              </div>
            ))}
          </div>
        </DetailBlock>
        <DetailBlock icon={Users} title="人才流动记录">
          <div className="space-y-3">
            {talent.map((movement) => (
              <TalentLine key={movement.id} movement={movement} />
            ))}
            {!talent.length && <p className="text-sm text-slate-500">暂无匹配的人才流动记录。</p>}
          </div>
        </DetailBlock>
      </div>
    </aside>
  );
}

function InfoPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 break-words text-sm font-semibold text-slate-800">{value}</div>
    </div>
  );
}

function PanelHeader({ icon: Icon, title, subtitle }: { icon: LucideIcon; title: string; subtitle: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-brand-900">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}

function DetailBlock({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-white p-4">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-brand-700">
          <Icon className="h-4 w-4" />
        </div>
        <h3 className="text-base font-semibold text-brand-900">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function NewsLine({ item }: { item: News }) {
  return (
    <div className="border-l-2 border-tealmark pl-3">
      <div className="text-sm font-medium text-slate-800">{item.title}</div>
      <div className="mt-1 text-xs leading-5 text-slate-500">{item.summary}</div>
    </div>
  );
}

function TalentLine({ movement }: { movement: TalentMovement }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-800">
        <span>{movement.fromCompany}</span>
        <ArrowRight className="h-3.5 w-3.5 text-brand-700" />
        <span>{movement.toCompany}</span>
      </div>
      <div className="mt-1 text-xs leading-5 text-slate-500">
        {movement.personName} · {movement.role} · {movement.department} · {movement.level} · {movement.date}
      </div>
    </div>
  );
}

function TalentMapSection({
  rows,
  roleFamilyData,
  selectedCompany,
  inboundSources,
  hasSearch
}: {
  rows: TalentMovement[];
  roleFamilyData: Array<{ family: string; count: number }>;
  selectedCompany: Company;
  inboundSources: Array<{ company: string; count: number }>;
  hasSearch: boolean;
}) {
  return (
    <section className="mt-8 rounded-xl border border-line bg-white p-5 shadow-panel">
      <div className="flex flex-col gap-2 border-b border-line pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="section-title">人才地图</h2>
          <p className="mt-1 text-sm text-slate-500">
            {hasSearch ? '当前已按关键词过滤人才流动、岗位族群与部门分布。' : '展示不同公司之间的人才来源、流向和岗位族群热度。'}
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-lg bg-brand-50 px-3 py-2 text-sm font-medium text-brand-700">
          <MapPinned className="h-4 w-4" />
          关键岗位画像：算法 / 产品 / 海外销售 / 供应链
        </span>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <div>
          <PanelHeader icon={Users} title="人才流向关系" subtitle="模拟跨公司人才流动记录" />
          <div className="flow-list">
            {rows.slice(0, 10).map((movement) => (
              <div className="flow-row" key={movement.id}>
                <div className="flow-company">{movement.fromCompany}</div>
                <div className="flow-arrow">
                  <span />
                  <ArrowRight className="h-4 w-4" />
                </div>
                <div className="flow-company target">{movement.toCompany}</div>
                <div className="flow-meta">
                  <strong>{movement.personName}</strong>
                  <span>{movement.role}</span>
                  <span>{movement.department}</span>
                </div>
              </div>
            ))}
            {!rows.length && <EmptyState title="暂无匹配流动" description="当前关键词下没有人才流动记录。" compact />}
          </div>
        </div>

        <div className="grid gap-5">
          <section>
            <PanelHeader icon={BarChart3} title="热门岗位族群" subtitle="按岗位名称和部门自动归类" />
            <div className="chart-box">
              <RoleFamilyChart data={roleFamilyData} />
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <div className="insight-box">
              <h3>重点人才来源</h3>
              <p className="text-sm text-slate-500">流入 {selectedCompany.name} 的模拟来源</p>
              <div className="mt-3 space-y-2">
                {inboundSources.length ? (
                  inboundSources.map((source) => (
                    <div className="flex items-center justify-between text-sm" key={source.company}>
                      <span className="text-slate-700">{source.company}</span>
                      <span className="font-semibold text-brand-900">{source.count}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">暂无明显流入记录。</p>
                )}
              </div>
            </div>
            <div className="insight-box">
              <h3>关键岗位画像</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {['算法工程师', '声学专家', '海外销售', '供应链专家', '产品经理'].map((tag) => (
                  <span className="rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-500">优先关注专家级研发、出海渠道和供应链复合背景人才。</p>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}

function RecruitmentTrendChart({ data }: { data: Company['recruitmentTrend'] }) {
  const width = 720;
  const height = 230;
  const padding = { top: 18, right: 22, bottom: 32, left: 40 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const maxActive = Math.max(...data.map((point) => point.activeJobs));
  const minActive = Math.min(...data.map((point) => point.activeJobs));
  const maxNew = Math.max(...data.map((point) => point.newJobs));
  const activeRange = Math.max(1, maxActive - minActive);
  const xFor = (index: number) => padding.left + (index / Math.max(1, data.length - 1)) * chartWidth;
  const yForActive = (value: number) => padding.top + chartHeight - ((value - minActive) / activeRange) * chartHeight;
  const points = data.map((point, index) => `${xFor(index)},${yForActive(point.activeJobs)}`).join(' ');
  const areaPoints = `${padding.left},${padding.top + chartHeight} ${points} ${padding.left + chartWidth},${padding.top + chartHeight}`;
  const barWidth = Math.max(12, chartWidth / data.length / 2.5);

  return (
    <div className="h-[230px] w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" role="img" aria-label="招聘动态趋势图">
        <defs>
          <linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="5%" stopColor="#2874d0" stopOpacity="0.32" />
            <stop offset="95%" stopColor="#2874d0" stopOpacity="0.03" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map((line) => {
          const y = padding.top + (line / 3) * chartHeight;
          return <line key={line} x1={padding.left} x2={padding.left + chartWidth} y1={y} y2={y} stroke="#e5edf7" strokeDasharray="4 4" />;
        })}
        {data.map((point, index) => {
          const x = xFor(index);
          const barHeight = (point.newJobs / Math.max(1, maxNew)) * (chartHeight * 0.34);
          return (
            <g key={point.date}>
              <title>{`${point.date}：在招 ${point.activeJobs}，新增 ${point.newJobs}`}</title>
              <rect
                x={x - barWidth / 2}
                y={padding.top + chartHeight - barHeight}
                width={barWidth}
                height={barHeight}
                rx="5"
                fill="#15a3a3"
                opacity="0.78"
              />
              <text x={x} y={height - 9} textAnchor="middle" fontSize="12" fill="#64748b">
                {point.date.slice(3)}
              </text>
            </g>
          );
        })}
        <polygon points={areaPoints} fill="url(#trendFill)" />
        <polyline points={points} fill="none" stroke="#2874d0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((point, index) => (
          <circle key={`${point.date}-dot`} cx={xFor(index)} cy={yForActive(point.activeJobs)} r="4" fill="#102e55" stroke="#ffffff" strokeWidth="2" />
        ))}
        <text x={padding.left} y={14} fontSize="12" fill="#64748b">
          在招岗位
        </text>
        <text x={width - padding.right - 70} y={14} fontSize="12" fill="#64748b">
          新增岗位
        </text>
      </svg>
    </div>
  );
}

function RoleFamilyChart({ data }: { data: Array<{ family: string; count: number }> }) {
  const max = Math.max(1, ...data.map((item) => item.count));

  return (
    <div className="space-y-4 py-2">
      {data.map((item) => (
        <div key={item.family} className="grid grid-cols-[88px_1fr_32px] items-center gap-3 text-sm">
          <span className="text-slate-600">{item.family}</span>
          <div className="h-5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-tealmark" style={{ width: `${Math.max(8, (item.count / max) * 100)}%` }} />
          </div>
          <span className="text-right font-semibold text-brand-900">{item.count}</span>
        </div>
      ))}
      {!data.length && <EmptyState title="暂无岗位族群" description="当前关键词下没有匹配岗位。" compact />}
    </div>
  );
}

function EmptyState({ title, description, compact = false }: { title: string; description: string; compact?: boolean }) {
  return (
    <div className={cn('rounded-lg border border-dashed border-line bg-slate-50 text-center', compact ? 'p-4' : 'p-8')}>
      <p className="font-medium text-slate-700">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}

function ReportModal({
  company,
  jobs: companyJobs,
  newsItems,
  talent,
  onClose,
  onDownload
}: {
  company: Company;
  jobs: Job[];
  newsItems: News[];
  talent: TalentMovement[];
  onClose: () => void;
  onDownload: () => void;
}) {
  return (
    <ModalShell title="报告已生成" subtitle={`${company.name} 招聘情报预览`} onClose={onClose}>
      <div className="space-y-4">
        <div className="rounded-lg bg-brand-50 p-4">
          <div className="text-sm text-brand-700">目标公司</div>
          <div className="mt-1 text-xl font-semibold text-brand-900">{company.name}</div>
          <p className="mt-2 text-sm leading-6 text-slate-600">{company.summary}</p>
        </div>
        <PreviewBlock title="招聘动态摘要">
          当前在招 {company.activeJobs} 个岗位，近 7 天新增 {company.newJobs7d} 个，招聘活跃度 {company.hiringScore}/100。
        </PreviewBlock>
        <PreviewBlock title="新增岗位">
          {companyJobs.slice(0, 3).map((job) => `${job.title}（${job.department}，${job.salaryRange}）`).join('；') || '暂无匹配岗位'}
        </PreviewBlock>
        <PreviewBlock title="重点人才流动">
          {talent
            .slice(0, 3)
            .map((movement) => `${movement.personName}：${movement.fromCompany} -> ${movement.toCompany}，${movement.role}`)
            .join('；') || '暂无匹配人才流动'}
        </PreviewBlock>
        <PreviewBlock title="舆情摘要">{company.sentimentSummary}</PreviewBlock>
        <PreviewBlock title="建议关注点">
          关注 {company.tags.slice(0, 3).join('、')} 方向的岗位增量、专家级人才流动和薪酬区间变化。
        </PreviewBlock>
        <div className="flex justify-end gap-2 pt-2">
          <button className="btn-secondary" onClick={onClose}>
            关闭
          </button>
          <button className="btn-primary" onClick={onDownload}>
            <Download className="h-4 w-4" />
            下载模拟报告
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function PreviewBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-sm font-semibold text-slate-800">{title}</div>
      <div className="mt-1 text-sm leading-6 text-slate-600">{children}</div>
    </div>
  );
}

function SourceModal({ statuses, onClose }: { statuses: DataSourceStatus[]; onClose: () => void }) {
  return (
    <ModalShell title="数据源状态" subtitle="模拟官网、招聘网站、新闻网站、微信公众号同步状态" onClose={onClose}>
      <div className="space-y-3">
        {statuses.map((status) => {
          const meta = sourceStatusMeta[status.status];
          const Icon = meta.icon;

          return (
            <div className="rounded-xl border border-line p-4" key={status.id}>
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-brand-700">
                    <Icon className={cn('h-5 w-5', status.status === 'syncing' && 'animate-spin')} />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800">{status.name}</div>
                    <div className="mt-1 text-xs text-slate-500">最近同步：{status.lastSyncedAt}</div>
                  </div>
                </div>
                <span className={cn('badge w-fit ring-1', meta.className)}>{meta.label}</span>
              </div>
              <div className="mt-4 grid gap-3 text-sm md:grid-cols-3">
                <InfoPill label="延迟" value={status.latency} />
                <InfoPill label="记录数" value={`${status.recordCount}`} />
                <InfoPill label="覆盖范围" value={status.coverage} />
              </div>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
}

function ModalShell({
  title,
  subtitle,
  children,
  onClose
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-2xl">
        <div className="sticky top-0 flex items-start justify-between gap-4 border-b border-line bg-white p-5">
          <div>
            <h2 className="text-xl font-semibold text-brand-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="关闭弹窗">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export default App;
