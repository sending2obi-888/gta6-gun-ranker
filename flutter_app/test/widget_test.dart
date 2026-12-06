import 'package:flutter_test/flutter_test.dart';
import 'package:gta6_gun_ranker/main.dart';

void main() {
  testWidgets('GTA 6 Gun Ranker boots with Google SSO, Favorites, and Notes', (
    WidgetTester tester,
  ) async {
    await tester.runAsync(() async {
      await tester.pumpWidget(const Gta6GunRankerApp());
      await Future<void>.delayed(const Duration(milliseconds: 350));
    });
    await tester.pump();
    expect(find.textContaining('Vice City Armory'), findsOneWidget);
    expect(find.textContaining('175 Firearms'), findsOneWidget);
    expect(find.text('Sign in'), findsOneWidget);
    expect(find.textContaining('Favorites ('), findsOneWidget);
    expect(find.textContaining('Notes ('), findsOneWidget);
  });
}
