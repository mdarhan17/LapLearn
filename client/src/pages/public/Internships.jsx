import { useState } from 'react';
import { InternshipCard } from '../../components/CourseCard.jsx';
import { Card, Empty, Load, PageHead, Pagination, SearchBox, Select } from '../../components/ui.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useDebounce } from '../../hooks/useSmall.js';

export default function Internships() {
  const [filters, setFilters] = useState({ search: '', mode: '', domain: '', payType: '', page: 1 });
  const search = useDebounce(filters.search);
  const set = (name) => (value) => setFilters((old) => ({ ...old, page: 1, [name]: value }));
  const state = useFetch('/public/internships', { ...filters, search });

  return (
    <>
      <PageHead title="Internships" text="Work on real tasks with a mentor. You get an offer letter at the start and a certificate at the end." doodle="bag" />
      <Card className="mb-6 flex flex-wrap gap-2.5 !p-3">
        <SearchBox value={filters.search} onChange={set('search')} placeholder="Search role or skill" />
        <Select label="Domain" value={filters.domain} onChange={set('domain')} options={[['', 'All domains'], ...(state.data?.domains || []).map((d) => [d, d])]} />
        <Select label="Mode" value={filters.mode} onChange={set('mode')} options={[['', 'Any mode'], ['online', 'Online'], ['offline', 'Offline'], ['hybrid', 'Hybrid']]} />
        <Select label="Payment" value={filters.payType} onChange={set('payType')} options={[['', 'Any payment'], ['stipend', 'With stipend'], ['unpaid', 'Unpaid'], ['fee', 'With fee']]} />
      </Card>
      <Load state={state}>
        {(data) => (
          <>
            {data.items.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.items.map((item) => <InternshipCard key={item._id} item={item} />)}</div> : <Card><Empty doodle="cone" title="No internship matches" text="Try another filter, or come back next week." /></Card>}
            <Pagination page={data.page} pages={data.pages} onChange={(page) => setFilters((old) => ({ ...old, page }))} />
          </>
        )}
      </Load>
    </>
  );
}
