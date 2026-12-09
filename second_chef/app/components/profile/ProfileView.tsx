"use client";

import { useEffect, useState } from 'react';
import { defaultMacros, type Profile } from '@/app/lib/chef-data';
import { photoFor } from '@/app/lib/issue-data';
import { useChef } from '../SecondChefProvider';
import { SideBlock, ViewOpener } from '../app/Editorial';

const labels = ['Energia', 'Fehérje', 'Szénhidrát', 'Zsír'];
const units = ['kcal', 'g', 'g', 'g'];
const profilePhoto = photoFor('Joghurtos parfé granolával és bogyós gyümölccsel');
const dislikeLimit = 100;

export default function ProfileView() {
  const { data, loading, saving, saveProfile, canEdit } = useChef();
  const [profile, setProfile] = useState<Profile>({ preference: '', allergyIds: [], dislikedIds: [], macros: [...defaultMacros] });
  const [dislikeQuery, setDislikeQuery] = useState('');
  useEffect(() => { if (data) setProfile(data.profile); }, [data]);
  const excluded = data?.allergens.filter(item => profile.allergyIds.includes(item.id)) ?? [];
  const dirty = !!data && JSON.stringify(profile) !== JSON.stringify(data.profile);
  const ingredientName = new Map(data?.ingredients.map(item => [item.id, item.name]) ?? []);
  const disliked = profile.dislikedIds.map(id => ({ id, name: ingredientName.get(id) ?? `#${id}` }))
    .sort((a, b) => a.name.localeCompare(b.name, 'hu'));
  const search = dislikeQuery.trim().toLocaleLowerCase('hu');
  const suggestions = search && data ? data.ingredients
    .filter(item => !profile.dislikedIds.includes(item.id) && item.name.toLocaleLowerCase('hu').includes(search))
    // Exact name first, then names starting with the search, so Enter picks the obvious one.
    .map(item => { const name = item.name.toLocaleLowerCase('hu'); return { item, rank: name === search ? 0 : name.startsWith(search) ? 1 : 2 }; })
    .sort((a, b) => a.rank - b.rank || a.item.name.localeCompare(b.item.name, 'hu'))
    .slice(0, 8).map(entry => entry.item) : [];
  const setDisliked = (dislikedIds: number[]) => setProfile(current => ({ ...current, dislikedIds }));
  const saveButton = (
    <button type="button" className="ed-button" disabled={saving || loading || !data || !canEdit}
      onClick={() => void saveProfile(profile)}>{saving ? 'Mentés…' : dirty ? 'Változások mentése' : 'Mentés'}</button>
  );
  return <>
    <ViewOpener
      tone="teal"
      kicker="Személyes beállítások"
      title="Profil"
      dek="Ezek alapján szabjuk személyre a találatokat: mit szeretsz, mit kerülj, és mennyi legyen egy adagban."
      stats={[
        { value: data ? excluded.length : '—', label: 'kizárt allergén' },
        { value: data ? disliked.length : '—', label: 'kerülendő alapanyag' },
        { value: data ? (profile.preference || 'Bármi') : '—', label: 'kedvelt kategória' },
        { value: data ? `${profile.macros[0]}` : '—', label: 'kcal cél adagonként' },
      ]}
      photo={profilePhoto}
      photoAlt="Joghurtos parfé granolával és bogyós gyümölccsel"
      actions={saveButton}
      editable
    />
    <div className="ed-wrap ed-body ed-split">
      <fieldset disabled={loading || saving || !data || !canEdit} className="ed-split__main ed-form">
        {loading && <p role="status" className="ed-loading">Profil betöltése…</p>}
        <section className="ed-panel">
          <p className="ed-panel__no">01</p>
          <div>
            <h2>Kedvenc receptkategória</h2>
            <p className="ed-muted">Az ajánlott receptek ebből a kategóriából kerülnek ki, a kamrád alapján.</p>
            <label className="ed-field">Kategória
              <select value={profile.preference} onChange={event => setProfile(current => ({ ...current, preference: event.target.value }))}>
                <option value="">Bármelyik kategória</option>
                {data?.categories.map(item => <option key={item.id} value={item.name}>{item.name}</option>)}
              </select>
            </label>
          </div>
        </section>
        <section className="ed-panel">
          <p className="ed-panel__no">02</p>
          <div>
            <h2>Mit zárjunk ki?</h2>
            <p className="ed-muted">A kizárás az adatbázisban rögzített allergénadatokra épül. Keresztszennyeződésre nem adható garancia.</p>
            <div className="ed-chips">{data?.allergens.map(item => {
              const selected = profile.allergyIds.includes(item.id);
              return <button key={item.id} type="button" aria-pressed={selected} className={selected ? 'active' : ''}
                onClick={() => setProfile(current => ({ ...current, allergyIds: selected
                  ? current.allergyIds.filter(id => id !== item.id) : [...current.allergyIds, item.id] }))}>{item.name}</button>;
            })}</div>
            {!data && !loading && <p className="ed-muted">Az allergénlista az adatbázisból töltődik be.</p>}
          </div>
        </section>
        <section className="ed-panel">
          <p className="ed-panel__no">03</p>
          <div>
            <h2>Kerülendő alapanyagok</h2>
            <p className="ed-muted">Ami nem ízlik: az ezeket tartalmazó receptek nem jelennek meg az ajánlatok között.</p>
            <label className="ed-field">Alapanyag keresése
              <input type="search" value={dislikeQuery} placeholder="pl. koriander"
                disabled={profile.dislikedIds.length >= dislikeLimit}
                onChange={event => setDislikeQuery(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter' && suggestions[0]) {
                    event.preventDefault();
                    setDisliked([...profile.dislikedIds, suggestions[0].id]);
                    setDislikeQuery('');
                  }
                }} />
            </label>
            {search && (
              <div className="ed-chips ed-chips--quiet" aria-label="Találatok">
                {suggestions.length ? suggestions.map(item => (
                  <button key={item.id} type="button" onClick={() => { setDisliked([...profile.dislikedIds, item.id]); setDislikeQuery(''); }}>
                    + {item.name}
                  </button>
                )) : <p className="ed-muted">Nincs ilyen alapanyag a listában.</p>}
              </div>
            )}
            <div className="ed-chips ed-dislikes" aria-label="Kerülendő alapanyagok">
              {disliked.length ? disliked.map(item => (
                <button key={item.id} type="button" className="active" aria-label={`${item.name} eltávolítása a kerülendők közül`}
                  onClick={() => setDisliked(profile.dislikedIds.filter(id => id !== item.id))}>
                  {item.name} <span aria-hidden="true">×</span>
                </button>
              )) : <p className="ed-muted">Még nincs kerülendő alapanyag.</p>}
            </div>
          </div>
        </section>
        <section className="ed-panel">
          <p className="ed-panel__no">04</p>
          <div>
            <h2>Makrócélok egy adaghoz</h2>
            <p className="ed-muted">Azonos alapanyag-egyezésnél a céljaidhoz közelebbi receptek kerülnek előrébb.</p>
            <div className="ed-macros">
              {labels.map((label, index) => <label key={label} className="ed-field">{label} ({units[index]})
                <input type="number" min={0} max={index === 0 ? 20000 : 2000} value={profile.macros[index]}
                  onChange={event => {
                    const value = Math.min(index === 0 ? 20000 : 2000, Math.max(0, Number(event.target.value)));
                    setProfile(current => ({ ...current, macros: current.macros.map((macro, position) =>
                      position === index ? value : macro) as Profile['macros'] }));
                  }} />
              </label>)}
            </div>
          </div>
        </section>
      </fieldset>
      <aside className="ed-split__aside" aria-label="Profil összefoglaló">
        <SideBlock title="Így látjuk most">
          <dl className="ed-summary">
            <div><dt>Kategória</dt><dd>{profile.preference || 'Bármelyik'}</dd></div>
            <div><dt>Kerülendő</dt><dd>{disliked.length ? disliked.map(item => item.name).join(', ') : 'Semmi'}</dd></div>
            <div><dt>Kizárva</dt><dd>{excluded.length ? excluded.map(item => item.name).join(', ') : 'Semmi'}</dd></div>
            <div><dt>Egy adag</dt><dd>{profile.macros[0]} kcal · {profile.macros[1]} g fehérje · {profile.macros[2]} g szénhidrát · {profile.macros[3]} g zsír</dd></div>
          </dl>
          {data && data.hiddenByDislikes > 0 && (
            <p className="ed-muted">A mentett kerülendők miatt {data.hiddenByDislikes} recept nem jelenik meg.</p>
          )}
          {dirty && <p className="ed-note">Nem mentett változások.</p>}
          {saveButton}
        </SideBlock>
        <SideBlock title="Mire hat a profil?">
          <p className="ed-muted">A Felfedezés oldalon a „Neked ajánljuk” lista és a sorrend is ezekből jön. Mentés után az ajánlatok azonnal frissülnek.</p>
          <a className="ed-link" href="#discover">Ajánlatok megnézése</a>
        </SideBlock>
      </aside>
    </div>
  </>;
}
