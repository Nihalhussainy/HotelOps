create table if not exists users (
    id bigserial primary key,
    username varchar(80) not null unique,
    display_name varchar(120) not null,
    password_hash varchar(200) not null,
    role varchar(40) not null,
    active boolean not null
);

create table if not exists recipes (
    id bigserial primary key,
    name varchar(120) not null unique,
    active boolean not null
);

alter table properties rename column name to display_name;

alter table properties add column if not exists hotel_name varchar(120);

update properties
set hotel_name = 'Hotel A'
where code = 'GRAND-1';

update properties
set active = false
where code <> 'GRAND-1';

insert into users (username, display_name, password_hash, role, active)
values
('storekeeper', 'Store Keeper', '{noop}store123', 'STORE_KEEPER', true),
('chef', 'Chef', '{noop}chef123', 'CHEF', true),
('fbmanager', 'F&B Manager', '{noop}manager123', 'F_AND_B_MANAGER', true),
('purchasemanager', 'Purchase Manager', '{noop}purchase123', 'PURCHASE_MANAGER', true)
on conflict (username) do nothing;

insert into ingredients (name, category, base_unit, par_level, reorder_level, pack_size, active)
values
('Chicken', 'Protein', 'KG', 30, 18, null, true),
('Mutton', 'Protein', 'KG', 20, 12, null, true),
('Rice', 'Dry Goods', 'KG', 80, 40, null, true),
('Onion', 'Produce', 'KG', 25, 12, null, true),
('Tomato', 'Produce', 'KG', 25, 12, null, true),
('Cooking Oil', 'Pantry', 'L', 20, 10, null, true)
on conflict (name) do nothing;

insert into recipes (name, active)
values
('Chicken Biryani', true),
('Mutton Biryani', true)
on conflict (name) do nothing;

create table if not exists recipe_ingredients (
    id bigserial primary key,
    recipe_id bigint not null references recipes(id),
    ingredient_id bigint not null references ingredients(id),
    quantity numeric(19,3) not null,
    unit varchar(20) not null
);

create table if not exists purchase_requests (
    id bigserial primary key,
    property_id bigint not null references properties(id),
    ingredient_id bigint not null references ingredients(id),
    requested_by_user_id bigint not null references users(id),
    reviewed_by_user_id bigint references users(id),
    requested_quantity numeric(19,3) not null,
    unit varchar(20) not null,
    current_stock numeric(19,3) not null,
    par_level numeric(19,3) not null,
    status varchar(20) not null,
    reason varchar(500),
    review_note varchar(500),
    requested_at timestamp with time zone not null,
    reviewed_at timestamp with time zone
);

create table if not exists purchase_orders (
    id bigserial primary key,
    property_id bigint not null references properties(id),
    purchase_request_id bigint not null unique references purchase_requests(id),
    created_by_user_id bigint not null references users(id),
    order_number varchar(80) not null unique,
    status varchar(20) not null,
    created_at timestamp with time zone not null
);

alter table stock_transactions
add column if not exists created_by_user_id bigint references users(id);

update stock_transactions st
set created_by_user_id = u.id
from users u
where st.created_by_user_id is null
  and u.username = 'storekeeper';

alter table stock_transactions
alter column created_by_user_id set not null;

insert into recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
select r.id, i.id, v.quantity, v.unit
from recipes r
join (
    values
        ('Chicken Biryani', 'Chicken', 0.250::numeric, 'KG'),
        ('Chicken Biryani', 'Rice', 0.150::numeric, 'KG'),
        ('Chicken Biryani', 'Onion', 0.050::numeric, 'KG'),
        ('Chicken Biryani', 'Tomato', 0.050::numeric, 'KG'),
        ('Chicken Biryani', 'Cooking Oil', 0.020::numeric, 'L'),
        ('Mutton Biryani', 'Mutton', 0.250::numeric, 'KG'),
        ('Mutton Biryani', 'Rice', 0.150::numeric, 'KG'),
        ('Mutton Biryani', 'Onion', 0.050::numeric, 'KG'),
        ('Mutton Biryani', 'Tomato', 0.050::numeric, 'KG'),
        ('Mutton Biryani', 'Cooking Oil', 0.020::numeric, 'L')
) as v(recipe_name, ingredient_name, quantity, unit) on r.name = v.recipe_name
join ingredients i on i.name = v.ingredient_name
where not exists (
    select 1 from recipe_ingredients ri where ri.recipe_id = r.id and ri.ingredient_id = i.id
);

insert into stock_transactions (
    property_id,
    ingredient_id,
    transaction_type,
    quantity,
    unit,
    base_quantity,
    signed_base_quantity,
    created_by_user_id,
    reference_type,
    reference_number,
    note,
    occurred_at
)
select p.id, i.id, 'RECEIVE', seed_quantity, i.base_unit, seed_quantity, seed_quantity, u.id, 'Opening Balance', 'OPEN-001', 'Phase 1 opening stock', now() - interval '2 days'
from properties p
cross join ingredients i
cross join users u
cross join (
    values
        ('Chicken', 40::numeric),
        ('Mutton', 30::numeric),
        ('Rice', 120::numeric),
        ('Onion', 35::numeric),
        ('Tomato', 35::numeric),
        ('Cooking Oil', 30::numeric)
) as s(ingredient_name, seed_quantity)
where p.code = 'GRAND-1'
  and u.username = 'storekeeper'
  and i.name = s.ingredient_name
on conflict do nothing;