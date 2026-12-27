//! Deterministic Ager Romanus simulation core: a Rust port of `src/sim.js` and its
//! 31 host-independent dependencies. State, saves, replays and canonical hashes are
//! byte-identical with the JavaScript core (verified by the shared conformance vectors).
// Independent browser modules are built directly from these files by
// tools/build-simulation.mjs. Keep their separate ABIs out of ager-wasm.
#[cfg(not(target_arch = "wasm32"))]
pub mod combat;
#[cfg(not(target_arch = "wasm32"))]
pub mod checkpoint;
#[cfg(not(target_arch = "wasm32"))]
pub mod labor;
#[cfg(not(target_arch = "wasm32"))]
pub mod landscape;
#[cfg(not(target_arch = "wasm32"))]
pub mod street;
#[cfg(not(target_arch = "wasm32"))]
pub mod picking;
#[cfg(not(target_arch = "wasm32"))]
pub mod region;
#[cfg(not(target_arch = "wasm32"))]
pub mod economy;
#[cfg(not(target_arch = "wasm32"))]
pub mod client;
#[cfg(not(target_arch = "wasm32"))]
pub mod panel;
#[cfg(not(target_arch = "wasm32"))]
pub mod households;
#[cfg(not(target_arch = "wasm32"))]
pub mod provisions;
#[cfg(not(target_arch = "wasm32"))]
pub mod routing;
pub mod value;
pub mod census;
pub mod json;
pub mod data;
pub mod kernel;
pub mod content;
pub mod sim;
pub mod settlement;
pub mod settlement_geography;
pub mod settlement_story;
pub mod settlement_world;
pub mod realm;
pub mod house;
pub mod civil_calendar;
pub mod agriculture_work;
pub mod chronicle_evidence;
pub mod chronology;
pub mod construction_labor;
pub mod contracts;
pub mod crop_calendars;
pub mod fire;
pub mod founding;
pub mod frontier_cities;
pub mod frontier_economy;
pub mod frontier_maps;
pub mod immersive_campaign;
pub mod legal_population;
pub mod living;
pub mod logistics;
pub mod maritime;
pub mod provincial_scenario;
pub mod regional_aid;
pub mod republican_governance;
pub mod scenario_contracts;
pub mod society;
pub mod society_credit;
pub mod society_food;
pub mod society_information;
pub mod society_religion;
pub mod society_validation;
pub mod towns;
pub mod town_houses;
pub mod town_supply;
pub mod inscriptions;
pub mod transport_graph;

pub use sim::{advance, command, create_world, export_replay, load_world, play_replay, save_world, state_hash, step_one_event, validate_command, validate_world};
pub use value::{Error, R, V};
