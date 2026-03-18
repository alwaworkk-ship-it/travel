"use client";

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";
import type { BrandBible, Client } from "@/lib/types";

Font.register({
  family: "Helvetica",
  fonts: [{ src: "Helvetica" }, { src: "Helvetica-Bold", fontWeight: "bold" }],
});

const styles = StyleSheet.create({
  page: { padding: 48, fontFamily: "Helvetica", backgroundColor: "#fff" },
  header: {
    backgroundColor: "#4f6ef7",
    color: "#fff",
    padding: 24,
    borderRadius: 8,
    marginBottom: 24,
  },
  headerTitle: { fontSize: 24, fontWeight: "bold", color: "#fff" },
  headerSub: { fontSize: 12, color: "#c7d2fe", marginTop: 4 },
  section: { marginBottom: 18 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#4f6ef7",
    borderBottomWidth: 1,
    borderBottomColor: "#e0eaff",
    paddingBottom: 4,
    marginBottom: 8,
  },
  text: { fontSize: 11, color: "#374151", lineHeight: 1.6 },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 48,
    right: 48,
    textAlign: "center",
    fontSize: 9,
    color: "#9ca3af",
  },
});

interface Props {
  client: Client;
  bible: BrandBible;
}

const Section = ({ title, content }: { title: string; content?: string }) =>
  content ? (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.text}>{content}</Text>
    </View>
  ) : null;

export function BrandBiblePDF({ client, bible }: Props) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Brand Bible</Text>
          <Text style={styles.headerSub}>{client.company_name} · {client.industry}</Text>
        </View>

        <Section title="Mission" content={bible.mission} />
        <Section title="Vision" content={bible.vision} />
        <Section title="Markenwerte" content={bible.values} />
        <Section title="Tone of Voice" content={bible.tone_of_voice} />
        <Section title="Content-Säulen" content={bible.content_pillars} />
        <Section title="Visuelle Richtlinien" content={bible.visual_guidelines} />
        <Section title="Do's" content={bible.dos} />
        <Section title="Don'ts" content={bible.donts} />

        <Text style={styles.footer}>
          Erstellt am {new Date().toLocaleDateString("de-DE")} · Vertraulich
        </Text>
      </Page>
    </Document>
  );
}
