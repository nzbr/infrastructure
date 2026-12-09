import type { DNSProviderImpl, RecordType } from "./index.ts";
import {Record, Zone} from "@pulumi/powerdns";

export const PowerDNS: DNSProviderImpl = (domain) => {
  // TODO: Make this overwriteable per domain if needed
  const zoneName = `${domain.name}.`;

  // At least for SERVFAIL, the Zone has to be created manually first
  const zone = Zone.get(domain.name, zoneName, {
    name: zoneName,
  }, {
    parent: domain,
  });

  Object.keys(domain.records).forEach(type => {
    Object.keys(domain.records[type as RecordType]!).forEach(name => {
      const record = domain.records[type as RecordType]![name]!;
      const recordName = `${(name === '@') ? '' : `${name}.`}${domain.name}.`;
      const resourceName = `${type} ${recordName}`;

      let records = record.records;
      if (type === 'TXT') {
        records = records.map(record =>
          '"' +
          record
            .replace('\\', '\\\\')
            .replace('"', '\\"')
          + '"'
        );
      }

      new Record(resourceName, {
        zone: zoneName,
        type,
        name: recordName,
        records,
        ttl: record.ttl || domain.defaultTTL,
      }, {
        parent: zone,
        dependsOn: [zone],
        aliases: [{type: "powerdns:index/recordset:Recordset"}],
      });
    });
  });
};
