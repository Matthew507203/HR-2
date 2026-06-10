import { companies, dataSourceStatuses, jobs, news, talentMovements } from '../data/mockData';

export const apiRoutes = {
  companies: '/api/companies',
  jobs: '/api/jobs',
  news: '/api/news',
  talentMap: '/api/talent-map'
};

// The UI reads through this service so a real backend can replace mock data later.
export const intelligenceApi = {
  async listCompanies() {
    return companies;
  },
  async listJobs() {
    return jobs;
  },
  async listNews() {
    return news;
  },
  async listTalentMovements() {
    return talentMovements;
  },
  async listDataSourceStatuses() {
    return dataSourceStatuses;
  }
};
