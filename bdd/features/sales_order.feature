Feature: Create Sales Order in Dynamics 365
  As an automation engineer
  I want to create a sales order in Dynamics 365 and verify it appears in All Sales Orders

  Background:
    Given I have a saved authenticated session
    And I open the Dynamics 365 home page

  Scenario: Create a new sales order for customer 100000
    When I open the hamburger menu
    And I open "Modules"
    And I open "Accounts Receivable"
    And I open "All Sales Orders"
    And I click "New" to create a sales order
    And I select customer account "100000"
    And I save the sales order
    Then I should see the created sales order in the All Sales Orders list
