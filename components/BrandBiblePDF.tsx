"use client";

import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { BrandBible, Client } from "@/lib/types";

const styles = StyleSheet.create({
  page: { padding: 48, fontFamily: "Helvetica", backgroundColor: "#fafafa" },
  header: {
    backgroundColor: "#4f6ef7",
    borderRadius: 8,
    padding: 28,
    marginBottom: 28,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  headerLeft: { flex: 1 },
  headerTitle: { fontSize: 26, fontFamily: "Helvetica-Bold", color: "#ffffff" },
  headerCompany: { fontSize: 14, color: "#c7d2fe", marginTop: 4 },
  headerDate: { fontSize: 10, color: "#a5b4fc", marginTop: 2 },
  metaRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 28,
    flexWrap: "wrap",
  },
  metaBox: {
    flex: 1,
    minWidth: 100,
    backgroundColor: "#eff6ff",
    borderRadius: 6,
    padding: 10,
  },
  metaLabel: { fontSize: 8, color: "#6b7280", fontFamily: "Helvetica-Bold", marginBottom: 3 },
  metaValue: { fontSize: 9, color: "#1f2937" },
  section: { marginBottom: 16 },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#4f6ef7",
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e7ff",
    marginBottom: 6,
  },
  sectionText: { fontSize: 10, color: "#374151", lineHeight: 1.6 },
  twoCol: { flexDirection: "row", gap: 16 },
  col: { flex: 1 },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 48,
    right: 48,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  footerText: { fontSize: 8, color: "#9ca3af" },
});

interface Props {
  client: Client;
  bible: Partial<BrandBible>;
}

function Section({ title, content }: { title: string; content?: string }) {
  if (!content) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionText}>{content}</Text>
    </View>
  );
}

export function BrandBiblePDF({ client, bible }: Props) {
  const today = new Date().toLocaleDateString("de-DE", { day: "2-digit", month: "long", year: "numeric" });

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>Brand Bible</Text>
            <Text style={styles.headerCompany}>{client.company_name}</Text>
            <Text style={styles.headerDate}>{client.industry}</Text>
          </View>
        </View>

        {/* Meta info */}
        <View style={styles.metaRow}>
          {client.brand_colors && (
            <View style={styles.metaBox}>
              <Text style={styles.metaLabel}>MARKENFARBEN</Text>
              <Text style={styles.metaValue}>{client.brand_colors}</Text>
            </View>
          )}
          {client.target_audience && (
            <View style={styles.metaBox}>
              <Text style={styles.metaLabel}>ZIELGRUPPE</Text>
              <Text style={styles.metaValue}>{client.target_audience.substring(0, 80)}</Text>
            </View>
          )}
          {client.platforms?.length > 0 && (
            <View style={styles.metaBox}>
              <Text style={styles.metaLabel}>PLATTFORMEN</Text>
              <Text style={styles.metaValue}>{client.platforms.join(", ")}</Text>
            </View>
          )}
        </View>

        {/* Sections */}
        <Section title="Mission" content={bible.mission} />
        <Section title="Vision" content={bible.vision} />
        <Section title="Markenwerte" content={bible.values} />

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Section title="Tone of Voice" content={bible.tone_of_voice} />
          </View>
          <View style={styles.col}>
            <Section title="Visuelle Richtlinien" content={bible.visual_guidelines} />
          </View>
        </View>

        <Section title="Content-Säulen" content={bible.content_pillars} />

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Section title="Do's ✓" content={bible.dos} />
          </View>
          <View style={styles.col}>
            <Section title="Don'ts ✗" content={bible.donts} />
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>{client.company_name} – Brand Bible</Text>
          <Text style={styles.footerText}>Erstellt am {today} · Vertraulich</Text>
        </View>
      </Page>
    </Document>
  );
}
