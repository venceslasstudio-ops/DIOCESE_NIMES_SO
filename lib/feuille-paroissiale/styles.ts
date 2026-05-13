// @ts-nocheck
import { StyleSheet } from '@react-pdf/renderer'

export const PALETTE = {
  black: '#000000',
  textMain: '#1a1a1a',
  caption: '#4a4a4a',
  separator: '#9a9a9a',
  bgSoft: '#f5f5f5',
  white: '#ffffff',
}

export const styles = StyleSheet.create({
  page: {
    paddingTop: 12,
    paddingBottom: 14,
    paddingHorizontal: 14,
    fontFamily: 'Inter',
    fontSize: 10,
    color: PALETTE.textMain,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    paddingBottom: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: PALETTE.black,
  },
  headerLeft: {
    width: 70,
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  headerRight: {
    width: 62,
    alignItems: 'center',
  },
  paroisseTitle: {
    fontFamily: 'EB Garamond',
    fontSize: 28,
    textAlign: 'center',
    color: PALETTE.black,
  },
  paroisseSubtitle: {
    fontFamily: 'Inter',
    fontSize: 9,
    textAlign: 'center',
    color: PALETTE.caption,
    marginTop: 2,
  },
  datesRange: {
    fontFamily: 'Inter',
    fontSize: 10,
    textAlign: 'center',
    color: PALETTE.textMain,
    marginTop: 4,
  },

  // Liturgical strip
  liturgicalStrip: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 4,
    marginBottom: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: PALETTE.black,
  },
  liturgicalText: {
    fontFamily: 'EB Garamond',
    fontSize: 12,
    color: PALETTE.textMain,
    textAlign: 'center',
  },

  // Columns
  columns: {
    flexDirection: 'row',
    gap: 6,
  },
  column: {
    flex: 1,
  },

  // Sections
  sectionTitle: {
    fontFamily: 'EB Garamond',
    fontSize: 14,
    color: PALETTE.black,
    marginBottom: 3,
    marginTop: 6,
  },
  sectionSubtitle: {
    fontFamily: 'Inter',
    fontSize: 10,
    fontWeight: 600,
    color: PALETTE.textMain,
    marginBottom: 2,
  },
  bodyText: {
    fontFamily: 'Inter',
    fontSize: 10,
    color: PALETTE.textMain,
    lineHeight: 1.4,
  },
  captionText: {
    fontFamily: 'Inter',
    fontSize: 8,
    color: PALETTE.caption,
    lineHeight: 1.3,
  },
  emptyText: {
    fontFamily: 'Inter',
    fontSize: 9,
    color: PALETTE.caption,
    marginTop: 2,
  },

  // Annonce item
  annonceItem: {
    marginBottom: 4,
  },
  annonceTitle: {
    fontFamily: 'Inter',
    fontSize: 11,
    fontWeight: 700,
    color: PALETTE.black,
  },
  annonceExtrait: {
    fontFamily: 'Inter',
    fontSize: 9,
    color: PALETTE.caption,
    lineHeight: 1.3,
  },

  // Event item
  eventItem: {
    marginBottom: 3,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  eventDate: {
    fontFamily: 'Inter',
    fontSize: 9,
    fontWeight: 600,
    color: PALETTE.textMain,
    width: 50,
  },
  eventTitle: {
    fontFamily: 'Inter',
    fontSize: 9,
    color: PALETTE.textMain,
    flex: 1,
  },
  eventMeta: {
    fontFamily: 'Inter',
    fontSize: 8,
    color: PALETTE.caption,
    width: '100%',
    marginTop: 1,
  },

  // Table (horaires)
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 1,
    borderBottomWidth: 0.25,
    borderBottomColor: PALETTE.separator,
  },
  tableCellDay: {
    width: 50,
    fontFamily: 'Inter',
    fontSize: 9,
    fontWeight: 600,
    color: PALETTE.textMain,
  },
  tableCellTime: {
    flex: 1,
    fontFamily: 'Inter',
    fontSize: 9,
    color: PALETTE.textMain,
  },
  tableCellPlace: {
    flex: 1,
    fontFamily: 'Inter',
    fontSize: 8,
    color: PALETTE.caption,
  },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 0.5,
    borderTopColor: PALETTE.black,
    paddingTop: 3,
  },
  footerLeft: {
    width: 120,
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  footerRight: {
    width: 80,
    alignItems: 'flex-end',
  },
  footerText: {
    fontFamily: 'Inter',
    fontSize: 7,
    color: PALETTE.caption,
  },
  footerUrl: {
    fontFamily: 'Inter',
    fontSize: 7,
    color: PALETTE.caption,
    marginRight: 4,
  },

  // Vie paroisse
  vieItem: {
    marginBottom: 2,
  },
  vieType: {
    fontFamily: 'Inter',
    fontSize: 8,
    fontWeight: 600,
    color: PALETTE.caption,
    textTransform: 'uppercase',
  },
  vieName: {
    fontFamily: 'Inter',
    fontSize: 9,
    color: PALETTE.textMain,
  },

  // Intentions
  intentionItem: {
    marginBottom: 2,
  },
  intentionText: {
    fontFamily: 'Inter',
    fontSize: 9,
    color: PALETTE.textMain,
  },
  intentionAuthor: {
    fontFamily: 'Inter',
    fontSize: 8,
    color: PALETTE.caption,
  },

  // Lectures
  lectureRef: {
    fontFamily: 'Inter',
    fontSize: 9,
    fontWeight: 600,
    color: PALETTE.textMain,
  },
  lectureText: {
    fontFamily: 'Inter',
    fontSize: 8,
    color: PALETTE.caption,
    lineHeight: 1.3,
  },
})
