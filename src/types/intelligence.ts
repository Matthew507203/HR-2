export type Sentiment = 'positive' | 'neutral' | 'negative';

export type NewsCategory = '招聘动态' | '产品发布' | '财报' | '舆情' | '组织调整';

export interface TrendPoint {
  date: string;
  activeJobs: number;
  newJobs: number;
}

export interface SalaryBand {
  role: string;
  range: string;
  percentile: string;
}

export interface OrgNode {
  name: string;
  focus: string;
  headcount: number;
}

export interface Company {
  id: string;
  name: string;
  industry: string;
  tags: string[];
  activeJobs: number;
  newJobs7d: number;
  hiringScore: number;
  sentiment: Sentiment;
  summary: string;
  headquarters: string;
  scale: string;
  founded: string;
  website: string;
  keyProducts: string[];
  financeSummary: string;
  sentimentSummary: string;
  salaryBands: SalaryBand[];
  orgNodes: OrgNode[];
  recruitmentTrend: TrendPoint[];
}

export interface Job {
  id: string;
  companyId: string;
  title: string;
  department: string;
  location: string;
  salaryRange: string;
  source: string;
  postedAt: string;
}

export interface News {
  id: string;
  companyId: string;
  title: string;
  source: string;
  category: NewsCategory;
  publishedAt: string;
  summary: string;
}

export interface TalentMovement {
  id: string;
  fromCompany: string;
  toCompany: string;
  personName: string;
  role: string;
  department: string;
  level: string;
  date: string;
}

export interface DataSourceStatus {
  id: string;
  name: string;
  status: 'synced' | 'syncing' | 'warning';
  lastSyncedAt: string;
  latency: string;
  recordCount: number;
  coverage: string;
}
