"use client";

import type { FormEvent } from "react";
import { photoFor } from "@/app/lib/issue-data";
import { useChef } from "../SecondChefProvider";
import { EmptyState, SideBlock, ViewOpener } from "../app/Editorial";

const shoppingPhoto = photoFor("Körtés-gorgonzolás rukkolasaláta dióval");

export default function ShoppingView() {
  const {
    shopping, addShoppingItems, setShoppingBought, removeShoppingItem, clearBoughtShopping, storedInAccount, notify,
  } = useChef();
  const bought = shopping.filter((item) => item.bought).length;
  const open = shopping.length - bought;
  const bySource = Object.entries(
    shopping.reduce<Record<string, number>>((result, item) => {
      if (!item.bought) {
        const source = item.source || "Kézzel hozzáadva";
        result[source] = (result[source] ?? 0) + 1;
      }
      return result;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  async function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    if (!name) return;
    const added = await addShoppingItems([{ name, qty: String(data.get("qty") ?? "").trim(), source: "" }]);
    if (added) {
      form.reset();
      notify("Tétel hozzáadva");
    }
  }
  function clearBought() {
    clearBoughtShopping();
    notify(bought ? `${bought} megvett tétel törölve` : "Nincs megvett tétel");
  }
  return (
    <>
      <ViewOpener
        dataStatus={false}
        kicker="Ami még hiányzik"
        title="Bevásárlólista"
        dek={`A receptlapon a „Hiányzók a listára” gomb ide teszi, ami nincs otthon. ${storedInAccount
          ? "A lista a fiókodban van, bármelyik eszközről eléred."
          : "Vendégként a lista ebben a böngészőben marad; belépéskor átkerül a fiókodba."}`}
        stats={[
          { value: open, label: "tétel hátravan" },
          { value: bought, label: "megvéve" },
          { value: bySource.length, label: "receptből" },
        ]}
        photo={shoppingPhoto}
        photoAlt="Rukkolasaláta körtével, gorgonzolával és dióval"
      />
      <div className="ed-wrap ed-body ed-split">
        <div className="ed-split__main">
          <form className="ed-add" onSubmit={addItem}>
            <input name="name" aria-label="Új tétel hozzáadása" placeholder="Új tétel, pl. salotta" required maxLength={120} />
            <input name="qty" aria-label="Mennyiség" placeholder="Mennyiség" maxLength={60} />
            <button className="ed-button" type="submit">Hozzáadás</button>
          </form>
          {shopping.length ? (
            <ul className="ed-list">
              {shopping.map((item) => (
                <li className={item.bought ? "bought" : ""} key={item.id}>
                  <input
                    type="checkbox"
                    checked={item.bought}
                    aria-label={`${item.name} megjelölése`}
                    onChange={(event) => setShoppingBought(item.id, event.target.checked)}
                  />
                  <div>
                    <strong>{item.name}</strong>
                    <small>{item.source || "Kézzel hozzáadva"}</small>
                  </div>
                  <span className="ed-list__qty">{item.qty}</span>
                  <button type="button" aria-label={`${item.name} törlése`}
                    onClick={() => removeShoppingItem(item.id)}>×</button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState mark="✓" title="A listád üres."
              actions={<a className="ed-button" href="#discover">Recept választása</a>}>
              <p>Minden megvan a következő főzéshez. Nyiss meg egy receptet, és tedd a listára, ami hiányzik.</p>
            </EmptyState>
          )}
        </div>
        <aside className="ed-split__aside" aria-label="Lista összefoglaló">
          <SideBlock title="Haladás">
            <p className="ed-big"><strong>{bought}</strong> / {shopping.length}</p>
            <span className="ed-progress" aria-hidden="true"><i style={{ width: `${shopping.length ? (bought / shopping.length) * 100 : 0}%` }} /></span>
            <button type="button" className="ed-button ed-button--ghost" onClick={clearBought} disabled={!bought}>Megvettek törlése</button>
          </SideBlock>
          <SideBlock title="Receptek szerint">
            {bySource.length ? (
              <ul className="ed-bars ed-bars--plain">
                {bySource.map(([source, count]) => <li key={source}><span>{source}</span><strong>{count}</strong></li>)}
              </ul>
            ) : <p className="ed-muted">Nincs hátralévő tétel.</p>}
          </SideBlock>
          <SideBlock title="Tipp">
            <p className="ed-muted">Ha a receptlapon átállítod az adagszámot, a hiányzó tételek mennyisége is ahhoz igazodik.</p>
          </SideBlock>
        </aside>
      </div>
    </>
  );
}
