import {A, AAAA, CAA_BUILDER, CNAME, MX, SRV, TXT} from "../dnscontrol/index.ts";

export const servers: { [key: string]: { ip4?: string; ip6?: string } } = {
  firestorm: {
    ip4: '46.38.250.20',
    ip6: '2a03:4000:b:120::1',
  },
  maelstrom: {
    ip4: '10.0.1.4',
  },
};

export const main: typeof servers = {
  firestorm: servers.firestorm!,
}

export const ip4 = Object.keys(main)
  .filter((k: string) => !!main[k]!.ip4)
  .map((k: string) => main[k]!.ip4!);
export const ip6 = Object.keys(main)
  .filter((k: string) => !!main[k]!.ip6)
  .map((k: string) => main[k]!.ip6!);

export const rootRecords = [
  ...ip4.map((ip) => A('@', ip)),
  ...ip6.map((ip) => AAAA('@', ip)),
];

export const serverRecords = [
  ...Object.keys(servers).filter((srv) => !!servers[srv]!.ip4).map((srv) => A(srv, servers[srv]!.ip4!)),
  ...Object.keys(servers).filter((srv) => !!servers[srv]!.ip6).map((srv) => AAAA(srv, servers[srv]!.ip6!)),
];

export const mailboxOrgRecords = [
  CNAME('autoconfig', 'mailbox.org.'),
  MX('@', 10, 'mxext1.mailbox.org.'),
  MX('@', 10, 'mxext2.mailbox.org.'),
  MX('@', 10, 'mxext3.mailbox.org.'),
  MX('@', 10, 'mxext4.mailbox.org.'),
  SRV('_autodiscover._tcp', 0, 0, 443, 'mailbox.org.'),
  TXT('@', 'v=spf1 include:mailbox.org ~all'),
  CNAME('mbo0001._domainkey', 'mbo0001._domainkey.mailbox.org.'),
  CNAME('mbo0002._domainkey', 'mbo0002._domainkey.mailbox.org.'),
  CNAME('mbo0003._domainkey', 'mbo0003._domainkey.mailbox.org.'),
  CNAME('mbo0004._domainkey', 'mbo0004._domainkey.mailbox.org.'),
  TXT('_dmarc', 'v=DMARC1;p=none;ruf=mailto:postmaster@nzbr.net'),
];

export const letsencryptRecords = [
  CAA_BUILDER({
    iodef: 'mailto:caa@nzbr.de',
    iodef_critical: true,
    issue: ['letsencrypt.org'],
    issue_critical: true,
    issuewild: ['letsencrypt.org'],
    issuewild_critical: true
  })
];
