import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CourseCard } from '../../components/CourseCard.jsx';
import { Button, Card, Empty, Load, PageHead, Pagination, SearchBox, Select } from '../../components/ui.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useDebounce } from '../../hooks/useSmall.js';
import { CATEGORIES, LEVELS } from '../../utils/categories.js';
import { plural } from '../../utils/format.js';

export default function Courses() {
  // The filters are part of the address, so a filtered list can be shared.
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const typed = useDebounce(search);
  const get = (name) => params.get(name) || '';
  const set = (name, value) => {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== 'page') next.delete('page');
    setParams(next, { replace: true });
  };
  useEffect(() => {
    if (typed !== get('search')) set('search', typed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed]);

  const state = useFetch('/public/courses', Object.fromEntries(params));
  return (
    <>
      <PageHead title="Courses" text="Every course is split into laps. Finish them one by one, with a trainer next to you." doodle="book" />
      <Card className="mb-6 flex flex-wrap gap-2.5 !p-3">
        <SearchBox value={search} onChange={setSearch} placeholder="Search courses" />
        <Select label="Category" value={get('category')} onChange={(v) => set('category', v)} options={[['', 'All topics'], ...Object.keys(CATEGORIES).map((c) => [c, c])]} />
        <Select label="Level" value={get('level')} onChange={(v) => set('level', v)} options={[['', 'All levels'], ...LEVELS.map((l) => [l, l])]} />
        <Select label="Price" value={get('price')} onChange={(v) => set('price', v)} options={[['', 'Any price'], ['free', 'Free'], ['paid', 'Paid']]} />
        <Select label="Sort by" value={get('sort')} onChange={(v) => set('sort', v)} options={[['', 'Newest'], ['rating', 'Best rated'], ['low', 'Lowest fee'], ['high', 'Highest fee']]} />
      </Card>
      <Load state={state}>
        {(data) => (
          <>
            <p className="mb-3 text-soft">{plural(data.total, 'course')} found</p>
            {data.items.length ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.items.map((course) => <CourseCard key={course._id} course={course} />)}</div>
            ) : (
              <Card><Empty doodle="cone" title="No course matches" text="Remove a filter or try another word."><Button kind="soft" onClick={() => { setSearch(''); setParams({}); }}>Clear filters</Button></Empty></Card>
            )}
            <Pagination page={data.page} pages={data.pages} onChange={(page) => set('page', page)} />
          </>
        )}
      </Load>
    </>
  );
}
