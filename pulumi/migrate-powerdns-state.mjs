import {readFile, writeFile} from "node:fs/promises";

const [inputPath, outputPath] = process.argv.slice(2);

if (!inputPath || !outputPath) {
  throw new Error("Usage: node migrate-powerdns-state.mjs INPUT OUTPUT");
}

const state = JSON.parse(await readFile(inputPath, "utf8"));
const resources = state.deployment?.resources;

if (!Array.isArray(resources)) {
  throw new Error("Checkpoint does not contain deployment resources");
}

const oldProvider = resources.find(resource =>
  resource.type === "pulumi:providers:powerdns" &&
  resource.urn.endsWith("::default_0_0_3")
);

if (!oldProvider) {
  throw new Error("Could not find the gonzolino/powerdns provider resource");
}

const oldProviderUrn = oldProvider.urn;
const newProviderUrn = oldProviderUrn.replace(
  "::default_0_0_3",
  "::default_2_5_0",
);

if (newProviderUrn === oldProviderUrn) {
  throw new Error("Could not derive the new PowerDNS provider URN");
}

oldProvider.urn = newProviderUrn;

let zones = 0;
let records = 0;

for (const resource of resources) {
  if (resource.provider?.startsWith(`${oldProviderUrn}::`)) {
    resource.provider = resource.provider.replace(oldProviderUrn, newProviderUrn);
  }

  if (resource.type === "powerdns:index/zone:Zone") {
    const name = resource.inputs?.name;
    if (typeof name !== "string") {
      throw new Error(`Zone ${resource.urn} has no name input`);
    }

    const zone = name.endsWith(".") ? name : `${name}.`;
    resource.inputs = {name: zone};
    resource.outputs = {
      ...resource.outputs,
      name: zone,
    };
    delete resource.outputs?.serverId;
    zones++;
  }

  if (
    resource.type === "powerdns:index/recordset:Recordset" ||
    resource.type === "powerdns:index/record:Record"
  ) {
    const {name, records: values, ttl, type, zoneId} = resource.inputs ?? {};
    if (
      typeof name !== "string" ||
      !Array.isArray(values) ||
      typeof ttl !== "number" ||
      typeof type !== "string" ||
      typeof zoneId !== "string"
    ) {
      throw new Error(`Record ${resource.urn} is missing required inputs`);
    }

    const zone = zoneId.endsWith(".") ? zoneId : `${zoneId}.`;
    const recordId = `${name}:::${type}`;
    resource.type = "powerdns:index/record:Record";
    resource.urn = resource.urn.replace(
      "powerdns:index/recordset:Recordset",
      "powerdns:index/record:Record",
    );
    resource.id = JSON.stringify({zone, id: recordId});
    resource.inputs = {name, records: values, ttl, type, zone};
    resource.outputs = {
      comments: [],
      disabled: false,
      name,
      recordId,
      records: values,
      ttl,
      type,
      zone,
    };
    records++;
  }
}

if (zones !== 3 || records !== 43) {
  throw new Error(`Expected 3 zones and 43 records, found ${zones} zones and ${records} records`);
}

await writeFile(outputPath, `${JSON.stringify(state, null, 2)}\n`);
console.log(`Migrated ${zones} zones and ${records} records to mmianl/powerdns`);
