import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, Card, Empty, Load, PageHead, Pagination, Person, SearchBox, Select, Status, Table } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useDebounce } from '../../hooks/useSmall.js';
import { niceDate } from '../../utils/format.js';

const STATUSES = ['Applied', 'Shortlisted', 'Selected', 'Rejected', 'Ongoing', 'Completed'];

export default function Applications() {
  const { user } = useAuth();
  const isStudent = user.role === 'student';
  const [params, setParams] = useSearchParams();
  const internship = params.get('internship') || '';
  const [filters, setFilters] = useState({ search: '', status: '', page: 1 });
  const search = useDebounce(filters.search);
  const state = useFetch('/applications', { ...filters, search, internship });
  const set = (name) => (value) => setFilters((old) => ({ ...old, page: 1, [name]: value }));

  const columns = [
    ...(isStudent ? [] : [['Student', (row) => <Link to={`/app/applications/${row._id}`} className="hover:text-brand"><Person user={row.student} text={row.student?.college} /></Link>]]),
    ['Internship', (row) => <Link to={`/app/applications/${row._id}`} className="link">{row.internship?.title}</Link>],
    ['Mentor', (row) => row.internship?.mentor?.name],
    ['Applied on', (row) => niceDate(row.createdAt)],
    ['Status', (row) => <Status value={row.status} />],
    ['Open', (row) => <Button size="sm" kind="soft" to={`/app/applications/${row._id}`}>Open</Button>],
  ];
  return (
    <>
      <PageHead title={isStudent ? 'My internships' : 'Applications'} text={isStudent ? 'Follow every application, from Applied to Completed.' : 'Read, shortlist and select. Then guide the work.'} doodle="bag">{isStudent && <Button kind="soft" to="/internships">Find internships</Button>}</PageHead>
      <Card>
        <div className="mb-3 flex flex-wrap gap-2.5">
          {!isStudent && <SearchBox value={filters.search} onChange={set('search')} placeholder="Search students" />}
          <Select label="Status" value={filters.status} onChange={set('status')} options={[['', 'All statuses'], ...STATUSES.map((s) => [s, s])]} />
          {internship && <Button kind="soft" onClick={() => setParams({})}>Show all internships</Button>}
        </div>
        <Load state={state}>
          {(data) => (
            <>
              <Table columns={columns} rows={data.items} empty={<Empty doodle="bag" title="No applications" text={isStudent ? 'Apply for an internship and follow it here.' : 'New applications appear here.'} />} />
              <Pagination page={data.page} pages={data.pages} onChange={(page) => setFilters((old) => ({ ...old, page }))} />
            </>
          )}
        </Load>
      </Card>
    </>
  );
}
