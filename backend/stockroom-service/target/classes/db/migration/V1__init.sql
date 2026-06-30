create table properties (
    id bigserial primary key,
    code varchar(50) not null unique,
    name varchar(120) not null,
    active boolean not null default true
);

create table ingredients (
    id bigserial primary key,
    name varchar(120) not null unique,
    category varchar(80) not null,
    base_unit varchar(20) not null,
    par_level numeric(19,3) not null,
    reorder_level numeric(19,3) not null,
    pack_size numeric(19,3),
    active boolean not null default true
);

create table stock_transactions (
    id bigserial primary key,
    property_id bigint not null references properties(id),
    ingredient_id bigint not null references ingredients(id),
    transaction_type varchar(20) not null,
    quantity numeric(19,3) not null,
    unit varchar(20) not null,
    base_quantity numeric(19,3) not null,
    signed_base_quantity numeric(19,3) not null,
    reference_type varchar(80),
    reference_number varchar(80),
    note varchar(500),
    occurred_at timestamp with time zone not null,
    created_at timestamp with time zone not null default now()
);

create index idx_stock_transactions_property_occurred_at on stock_transactions(property_id, occurred_at desc);
create index idx_stock_transactions_ingredient_occurred_at on stock_transactions(ingredient_id, occurred_at desc);

insert into properties (code, name, active) values
('GRAND-1', 'Grand Hotel - Main Property', true),
('GRAND-2', 'Grand Hotel - Lakeside Property', true);

insert into ingredients (name, category, base_unit, par_level, reorder_level, pack_size, active) values
('Chicken Breast', 'Protein', 'KG', 40, 20, null, true),
('Basmati Rice', 'Dry Goods', 'KG', 60, 30, null, true),
('Olive Oil', 'Pantry', 'L', 25, 12, null, true),
('Eggs', 'Dairy & Eggs', 'PIECE', 300, 150, 30, true),
('Butter', 'Dairy', 'KG', 12, 6, null, true),
('Tomato', 'Produce', 'KG', 35, 18, null, true),
('Milk', 'Dairy', 'L', 40, 20, null, true),
('Sugar', 'Dry Goods', 'KG', 20, 10, null, true);

insert into stock_transactions (
    property_id,
    ingredient_id,
    transaction_type,
    quantity,
    unit,
    base_quantity,
    signed_base_quantity,
    reference_type,
    reference_number,
    note,
    occurred_at
)
select p.id, i.id, 'RECEIVE', 100, i.base_unit, 100, 100, 'Opening Balance', 'OPEN-001', 'Seed opening stock', now() - interval '2 days'
from properties p cross join ingredients i
where p.code = 'GRAND-1';

insert into stock_transactions (
    property_id,
    ingredient_id,
    transaction_type,
    quantity,
    unit,
    base_quantity,
    signed_base_quantity,
    reference_type,
    reference_number,
    note,
    occurred_at
)
select p.id, i.id, 'RECEIVE', 70, i.base_unit, 70, 70, 'Opening Balance', 'OPEN-002', 'Seed opening stock', now() - interval '1 days'
from properties p cross join ingredients i
where p.code = 'GRAND-2';
